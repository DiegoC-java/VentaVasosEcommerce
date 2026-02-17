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
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
)

func main() {
	logger.Info("Starting api-gateway...")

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

	// Setup router
	router := mux.NewRouter()

	// Health endpoints (no auth required)
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// API routes with rate limiting
	api := router.PathPrefix("/api/v1").Subrouter()
	api.Use(rateLimiter.Limit)
	api.Use(middleware.LoggingMiddleware)

	// Public routes (no auth)
	api.HandleFunc("/products", serviceProxy.ProxyToCatalog).Methods("GET")
	api.HandleFunc("/products/{id}", serviceProxy.ProxyToCatalog).Methods("GET")

	// Protected routes (JWT required)
	protected := api.PathPrefix("").Subrouter()
	protected.Use(authMiddleware.Authenticate)

	// Cart & Orders
	protected.HandleFunc("/cart", serviceProxy.ProxyToOrder).Methods("GET", "POST", "DELETE")
	protected.HandleFunc("/cart/items", serviceProxy.ProxyToOrder).Methods("POST")
	protected.HandleFunc("/cart/items/{id}", serviceProxy.ProxyToOrder).Methods("DELETE")
	protected.HandleFunc("/orders", serviceProxy.ProxyToOrder).Methods("GET", "POST")
	protected.HandleFunc("/orders/{id}", serviceProxy.ProxyToOrder).Methods("GET")
	protected.HandleFunc("/orders/{id}/payment", serviceProxy.ProxyToOrder).Methods("POST")

	// Tracking
	protected.HandleFunc("/shipments/{id}", serviceProxy.ProxyToTracking).Methods("GET")
	protected.HandleFunc("/shipments/{id}/eta", serviceProxy.ProxyToTracking).Methods("GET")
	protected.HandleFunc("/shipments/{id}/updates", serviceProxy.ProxyToTracking).Methods("GET")

	// Driver routes (role: DRIVER)
	driverRoutes := protected.PathPrefix("").Subrouter()
	driverRoutes.Use(middleware.RequireRole("DRIVER"))
	driverRoutes.HandleFunc("/shipments/{id}/location", serviceProxy.ProxyToTracking).Methods("POST")
	driverRoutes.HandleFunc("/driver/{driver_id}/current", serviceProxy.ProxyToTracking).Methods("GET")

	// Admin routes (role: ADMIN)
	adminRoutes := protected.PathPrefix("").Subrouter()
	adminRoutes.Use(middleware.RequireRole("ADMIN"))
	adminRoutes.HandleFunc("/products", serviceProxy.ProxyToCatalog).Methods("POST", "PUT", "DELETE")
	adminRoutes.HandleFunc("/products/{id}/stock", serviceProxy.ProxyToCatalog).Methods("PATCH")

	// CORS configuration
	corsHandler := cors.New(cors.Options{
		AllowedOrigins:   []string{"http://localhost:3000", "https://ventavasos.cl"},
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
