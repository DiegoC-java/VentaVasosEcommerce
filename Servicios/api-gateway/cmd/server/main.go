package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	"github.com/rs/cors"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/api-gateway/internal/handlers"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/api-gateway/internal/middleware"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/api-gateway/internal/proxy"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/database"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
)

func main() {
	logger.Info("Starting api-gateway...")

	// Initialize Database
	if err := database.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to database:", err)
	}
	defer database.Close()

	// Initialize Redis
	if err := redisClient.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to Redis:", err)
	}
	defer redisClient.Close()

	redis := redisClient.GetClient()

	// Initialize middleware
	rateLimiter := middleware.NewRateLimiter(redis)
	authMiddleware := middleware.NewAuthMiddleware()

	// Initialize proxy
	serviceProxy := proxy.NewServiceProxy()

	// Initialize handlers
	healthHandler := handlers.NewHealthHandler(redis)
	authHandler := handlers.NewAuthHandler(database.GetPool(), redis)

	// Setup router
	router := mux.NewRouter()

	// Health endpoints (no auth required)
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// Swagger UI
	router.HandleFunc("/docs", handlers.SwaggerUI).Methods("GET")
	router.HandleFunc("/docs/", handlers.SwaggerUI).Methods("GET")
	router.HandleFunc("/docs/openapi.json", handlers.SwaggerSpec).Methods("GET")
	router.HandleFunc("/docs/static/swagger-ui.css", handlers.SwaggerStaticCSS).Methods("GET")
	router.HandleFunc("/docs/static/swagger-ui-bundle.js", handlers.SwaggerStaticJS).Methods("GET")

	// Security headers en todas las rutas
	router.Use(middleware.SecurityHeaders)
	router.Use(middleware.LimitBodySize(2 << 20)) // 2 MB max body

	// API routes with rate limiting
	api := router.PathPrefix("/api/v1").Subrouter()
	api.Use(rateLimiter.Limit)
	api.Use(middleware.LoggingMiddleware)
	api.Use(middleware.ValidateContentType)

	// Authentication routes (public)
	api.HandleFunc("/auth/login", authHandler.Login).Methods("POST", "OPTIONS")
	api.HandleFunc("/auth/register", authHandler.Register).Methods("POST", "OPTIONS")
	api.HandleFunc("/auth/google", authHandler.GoogleAuth).Methods("POST", "OPTIONS")
	api.HandleFunc("/auth/forgot-password", authHandler.ForgotPassword).Methods("POST", "OPTIONS")
	api.HandleFunc("/auth/reset-password", authHandler.ResetPassword).Methods("POST", "OPTIONS")
	api.HandleFunc("/auth/verify-email", authHandler.VerifyEmail).Methods("GET", "OPTIONS")

	// Public products (no auth)
	api.HandleFunc("/products", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	api.HandleFunc("/products/{id:[0-9]+}", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	api.HandleFunc("/products/{id:[0-9]+}/price", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	api.HandleFunc("/products/{id:[0-9]+}/reviews", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	api.HandleFunc("/products/check-stock", serviceProxy.ProxyToCatalog).Methods("POST", "OPTIONS")

	// Protected routes (JWT required)
	protected := api.PathPrefix("").Subrouter()
	protected.Use(authMiddleware.Authenticate)

	// User profile
	protected.HandleFunc("/auth/me", authHandler.GetProfile).Methods("GET", "OPTIONS")
	protected.HandleFunc("/auth/profile", authHandler.UpdateProfile).Methods("PUT", "OPTIONS")

	// Admin routes (role: ADMIN) - DEFINIR ANTES QUE RUTAS GENERALES
	adminRoutes := protected.PathPrefix("/admin").Subrouter()
	adminRoutes.Use(middleware.RequireRole("ADMIN"))

	adminRoutes.HandleFunc("/orders", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/orders/manual", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")
	adminRoutes.HandleFunc("/orders/{id:[0-9]+}", serviceProxy.ProxyToOrder).Methods("PATCH", "DELETE", "OPTIONS")
	adminRoutes.HandleFunc("/orders/{id:[0-9]+}/status", serviceProxy.ProxyToOrder).Methods("PATCH", "OPTIONS")
	adminRoutes.HandleFunc("/orders/{id:[0-9]+}/payment-status", serviceProxy.ProxyToOrder).Methods("PATCH", "OPTIONS")
	adminRoutes.HandleFunc("/users", authHandler.GetAllUsers).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/users/{id:[0-9]+}", authHandler.GetUserDetails).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/users/{id:[0-9]+}/role", authHandler.UpdateUserRole).Methods("PATCH", "OPTIONS")
	adminRoutes.HandleFunc("/users/{id:[0-9]+}", authHandler.DeleteUser).Methods("DELETE", "OPTIONS")
	adminRoutes.HandleFunc("/orders/{id:[0-9]+}/cancel", serviceProxy.ProxyToOrder).Methods("PATCH", "OPTIONS")
	adminRoutes.HandleFunc("/reports/sales", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/reports/orders/csv", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/reports/orders/pdf", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/reports/inventory", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	adminRoutes.HandleFunc("/coupons", serviceProxy.ProxyToOrder).Methods("GET", "POST", "DELETE", "OPTIONS")
	adminRoutes.HandleFunc("/coupons/{id:[0-9]+}", serviceProxy.ProxyToOrder).Methods("DELETE", "OPTIONS")
	adminRoutes.HandleFunc("/coupons/{id:[0-9]+}/publish", serviceProxy.ProxyToOrder).Methods("PUT", "OPTIONS")

	// General protected routes (Cart & Orders)
	protected.HandleFunc("/cart", serviceProxy.ProxyToOrder).Methods("GET", "DELETE", "OPTIONS")
	protected.HandleFunc("/cart/items", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")
	protected.HandleFunc("/cart/items/{id}", serviceProxy.ProxyToOrder).Methods("DELETE", "OPTIONS")
	protected.HandleFunc("/orders", serviceProxy.ProxyToOrder).Methods("GET", "POST", "OPTIONS")
	protected.HandleFunc("/orders/{id:[0-9]+}", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	protected.HandleFunc("/orders/user/{user_id:[0-9]+}", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	protected.HandleFunc("/orders/{id:[0-9]+}/payment", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")

	// Payment routes (MercadoPago)
	protected.HandleFunc("/payments/create", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")
	api.HandleFunc("/payments/public-key", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	api.HandleFunc("/webhooks/mercadopago", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")

	// Admin product management (Catalog) - ADMIN only, same URL paths as public product routes
	requireAdmin := middleware.RequireRole("ADMIN")
	protected.Handle("/products", requireAdmin(http.HandlerFunc(serviceProxy.ProxyToCatalog))).Methods("POST", "OPTIONS")
	protected.Handle("/products/{id:[0-9]+}", requireAdmin(http.HandlerFunc(serviceProxy.ProxyToCatalog))).Methods("PUT", "DELETE", "OPTIONS")
	protected.Handle("/products/{id:[0-9]+}/stock", requireAdmin(http.HandlerFunc(serviceProxy.ProxyToCatalog))).Methods("PATCH", "OPTIONS")

	// Customer product actions
	protected.HandleFunc("/products/{id:[0-9]+}/reviews", serviceProxy.ProxyToCatalog).Methods("POST", "OPTIONS")

	// Image uploads (MinIO via Catalog Service)
	protected.HandleFunc("/uploads/image", serviceProxy.ProxyToCatalog).Methods("POST", "DELETE", "OPTIONS")

	// Favorites (Wishlist)
	protected.HandleFunc("/favorites", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")
	protected.HandleFunc("/favorites/{id:[0-9]+}", serviceProxy.ProxyToCatalog).Methods("POST", "DELETE", "OPTIONS")
	protected.HandleFunc("/favorites/{id:[0-9]+}/check", serviceProxy.ProxyToCatalog).Methods("GET", "OPTIONS")

	// Coupons (public y protected)
	api.HandleFunc("/coupons", serviceProxy.ProxyToOrder).Methods("GET", "OPTIONS")
	protected.HandleFunc("/coupons/validate", serviceProxy.ProxyToOrder).Methods("POST", "OPTIONS")

	// CORS configuration
	corsHandler := cors.New(cors.Options{
		AllowedOrigins:   []string{"http://localhost:3000", "http://0.0.0.0:3000", "https://ventavasos.cl"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Authorization", "Content-Type", "X-User-ID"},
		AllowCredentials: true,
		MaxAge:           300,
	}).Handler(router)

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      corsHandler,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	go func() {
		logger.Info("API Gateway listening on port:", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Server error:", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Fatal("Server forced to shutdown:", err)
	}

	logger.Info("Server exited properly")
}
