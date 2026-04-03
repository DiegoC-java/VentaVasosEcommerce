package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/catalog-service/internal/handlers"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/catalog-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/catalog-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/database"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
)

func main() {
	logger.Info("Starting Catalog Service...")

	// Connect to PostgreSQL
	if err := database.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to database:", err)
	}
	defer database.Close()

	// Connect to Redis
	if err := redisClient.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to Redis:", err)
	}
	defer redisClient.Close()

	// Initialize repository
	productRepo := repository.NewProductRepository(database.GetPool(), redisClient.GetClient())

	// Initialize service
	productService := services.NewProductService(productRepo)

	// Initialize handlers
	productHandler := handlers.NewProductHandler(productService)
	healthHandler := handlers.NewHealthHandler(database.GetPool(), redisClient.GetClient())

	// Initialize upload handler (MinIO)
	uploadHandler, err := handlers.NewUploadHandler()
	if err != nil {
		logger.Error("Failed to initialize upload handler:", err)
	}

	// Setup router
	router := mux.NewRouter()

	// Health endpoints
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// Product endpoints
	router.HandleFunc("/api/v1/products", productHandler.ListProducts).Methods("GET")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}", productHandler.GetProduct).Methods("GET")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}/reviews", productHandler.GetProductReviews).Methods("GET")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}/reviews", productHandler.UpsertProductReview).Methods("POST")
	router.HandleFunc("/api/v1/products", productHandler.CreateProduct).Methods("POST")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}", productHandler.UpdateProduct).Methods("PUT")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}", productHandler.DeleteProduct).Methods("DELETE")
	router.HandleFunc("/api/v1/products/{id:[0-9]+}/stock", productHandler.UpdateStock).Methods("PATCH")
	router.HandleFunc("/api/v1/products/check-stock", productHandler.CheckStockAvailability).Methods("POST")
	// Favorites endpoints
	router.HandleFunc("/api/v1/favorites", productHandler.GetUserFavorites).Methods("GET")
	router.HandleFunc("/api/v1/favorites/{id:[0-9]+}", productHandler.AddToFavorites).Methods("POST")
	router.HandleFunc("/api/v1/favorites/{id:[0-9]+}", productHandler.RemoveFromFavorites).Methods("DELETE")
	router.HandleFunc("/api/v1/favorites/{id:[0-9]+}/check", productHandler.CheckIsFavorite).Methods("GET")
	// Admin endpoints
	router.HandleFunc("/api/v1/admin/reports/inventory", productHandler.GetInventoryReport).Methods("GET")
	// Dynamic pricing endpoints
	router.HandleFunc("/api/v1/products/{id:[0-9]+}/price", productHandler.GetProductPrice).Methods("GET")

	// Upload endpoints (MinIO)
	if uploadHandler != nil {
		router.HandleFunc("/api/v1/uploads/image", uploadHandler.UploadImage).Methods("POST")
		router.HandleFunc("/api/v1/uploads/image", uploadHandler.DeleteImage).Methods("DELETE")
	}

	// Get port from env
	port := getEnvOrDefault("PORT", "8081")
	addr := fmt.Sprintf(":%s", port)

	// Create HTTP server
	srv := &http.Server{
		Addr:         addr,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Start server in a goroutine
	go func() {
		logger.Info(fmt.Sprintf("Catalog Service listening on port %s", port))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Server failed to start:", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down server...")

	// Graceful shutdown with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Error("Server forced to shutdown:", err)
	}

	logger.Info("Server stopped")
}

func getEnvOrDefault(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
