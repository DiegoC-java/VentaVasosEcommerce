package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/database"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/handlers"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/websocket"
)

func main() {
	logger.Info("Starting tracking-service...")

	// Initialize database
	if err := database.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to database:", err)
	}
	defer database.Close()

	// Initialize Redis
	if err := redisClient.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to Redis:", err)
	}
	defer redisClient.Close()

	// Initialize WebSocket hub
	hub := websocket.NewHub()
	go hub.Run()

	// Initialize repository, service, and handlers
	trackingRepo := repository.NewTrackingRepository(database.GetPool(), redisClient.GetClient())
	trackingService := services.NewTrackingService(trackingRepo, redisClient.GetClient(), hub)
	trackingHandler := handlers.NewTrackingHandler(trackingService)
	wsHandler := handlers.NewWebSocketHandler(hub)
	healthHandler := handlers.NewHealthHandler(database.GetPool(), redisClient.GetClient())

	// Start Redis subscriber for location updates
	go trackingService.StartLocationSubscriber()

	// Setup router
	router := mux.NewRouter()

	// Health endpoints
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// WebSocket endpoint
	router.HandleFunc("/ws/track/{shipment_id}", wsHandler.HandleConnection)

	// Tracking endpoints
	api := router.PathPrefix("/api/v1").Subrouter()
	api.HandleFunc("/shipments/{id}", trackingHandler.GetShipment).Methods("GET")
	api.HandleFunc("/shipments/by-tracking/{tracking_id}", trackingHandler.GetShipmentByTracking).Methods("GET")
	api.HandleFunc("/shipments/{id}/location", trackingHandler.UpdateLocation).Methods("POST")
	api.HandleFunc("/shipments/{id}/eta", trackingHandler.GetETA).Methods("GET")
	api.HandleFunc("/shipments/{id}/updates", trackingHandler.GetUpdates).Methods("GET")
	api.HandleFunc("/driver/{driver_id}/current", trackingHandler.GetDriverCurrent).Methods("GET")

	// Admin endpoints
	api.HandleFunc("/admin/shipments", trackingHandler.GetAllShipments).Methods("GET")
	api.HandleFunc("/admin/shipments/{id}/assign", trackingHandler.AssignDriver).Methods("POST")
	api.HandleFunc("/admin/shipments/{id}/status", trackingHandler.UpdateShipmentStatus).Methods("PATCH")

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8083"
	}

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	go func() {
		logger.Info("Tracking service listening on port:", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Server error:", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down server...")
	hub.Stop()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Fatal("Server forced to shutdown:", err)
	}

	logger.Info("Server exited properly")
}
