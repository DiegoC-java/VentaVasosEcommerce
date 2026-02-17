package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/notification-service/internal/handlers"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/notification-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
)

func main() {
	logger.Info("Starting notification-service...")

	// Initialize Redis
	if err := redisClient.ConnectFromEnv(); err != nil {
		logger.Fatal("Failed to connect to Redis:", err)
	}
	defer redisClient.Close()

	// Initialize services
	emailService := services.NewEmailService()
	smsService := services.NewSMSService()
	notificationService := services.NewNotificationService(emailService, smsService, redisClient.GetClient())

	// Start queue consumer
	go notificationService.StartQueueConsumer()

	// Initialize handlers
	notificationHandler := handlers.NewNotificationHandler(notificationService)
	healthHandler := handlers.NewHealthHandler(redisClient.GetClient())

	// Setup router
	router := mux.NewRouter()

	// Health endpoints
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// Notification endpoints
	api := router.PathPrefix("/api/v1").Subrouter()
	api.HandleFunc("/notifications/email", notificationHandler.SendEmail).Methods("POST")
	api.HandleFunc("/notifications/sms", notificationHandler.SendSMS).Methods("POST")
	api.HandleFunc("/notifications/push", notificationHandler.SendPush).Methods("POST")

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8084"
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
		logger.Info("Notification service listening on port:", port)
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
