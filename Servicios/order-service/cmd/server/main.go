package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/handlers"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/database"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	redisClient "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/redis"
)

func main() {
	logger.Info("Starting order-service...")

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

	// Initialize repository, service, and handlers
	orderRepo := repository.NewOrderRepository(database.GetPool(), redisClient.GetClient())
	orderService := services.NewOrderService(orderRepo, redisClient.GetClient())
	orderHandler := handlers.NewOrderHandler(orderService)
	paymentService := services.NewPaymentService()
	paymentHandler := handlers.NewPaymentHandler(orderRepo, paymentService, redisClient.GetClient())
	healthHandler := handlers.NewHealthHandler(database.GetPool(), redisClient.GetClient())

	// Setup router
	router := mux.NewRouter()

	// Health endpoints
	router.HandleFunc("/health", healthHandler.Health).Methods("GET")
	router.HandleFunc("/ready", healthHandler.Ready).Methods("GET")

	// Order endpoints
	api := router.PathPrefix("/api/v1").Subrouter()
	api.HandleFunc("/cart", orderHandler.GetCart).Methods("GET")
	api.HandleFunc("/cart", orderHandler.ClearCart).Methods("DELETE")
	api.HandleFunc("/cart/items", orderHandler.AddToCart).Methods("POST")
	api.HandleFunc("/cart/items/{product_id}", orderHandler.RemoveFromCart).Methods("DELETE")
	api.HandleFunc("/orders", orderHandler.GetMyOrders).Methods("GET")
	api.HandleFunc("/orders", orderHandler.CreateOrder).Methods("POST")
	api.HandleFunc("/orders/{id}", orderHandler.GetOrder).Methods("GET")
	api.HandleFunc("/orders/user/{user_id}", orderHandler.GetUserOrders).Methods("GET")
	api.HandleFunc("/orders/{id}/payment", orderHandler.ProcessPayment).Methods("POST")
	api.HandleFunc("/webhooks/webpay", orderHandler.WebpayWebhook).Methods("POST")

	// Admin endpoints
	api.HandleFunc("/admin/orders", orderHandler.GetAllOrders).Methods("GET")
	api.HandleFunc("/admin/orders/manual", orderHandler.CreateManualOrder).Methods("POST")
	api.HandleFunc("/admin/orders/{id}", orderHandler.UpdateOrderAdmin).Methods("PATCH")
	api.HandleFunc("/admin/orders/{id}", orderHandler.DeleteOrderAdmin).Methods("DELETE")
	api.HandleFunc("/admin/orders/{id}/status", orderHandler.UpdateOrderStatus).Methods("PATCH")
	api.HandleFunc("/admin/orders/{id}/payment-status", orderHandler.UpdatePaymentStatus).Methods("PATCH")
	api.HandleFunc("/admin/orders/{id}/cancel", orderHandler.CancelOrder).Methods("PATCH")
	api.HandleFunc("/admin/reports/sales", orderHandler.GetSalesReport).Methods("GET")
	api.HandleFunc("/admin/reports/orders/csv", orderHandler.ExportOrdersCSV).Methods("GET")
	api.HandleFunc("/admin/reports/orders/pdf", orderHandler.ExportOrdersPDF).Methods("GET")
	api.HandleFunc("/admin/coupons", orderHandler.GetAllCoupons).Methods("GET")
	api.HandleFunc("/admin/coupons", orderHandler.CreateCoupon).Methods("POST")
	api.HandleFunc("/admin/coupons", orderHandler.DeleteAllCoupons).Methods("DELETE")
	api.HandleFunc("/admin/coupons/{id}", orderHandler.DeleteCoupon).Methods("DELETE")
	api.HandleFunc("/admin/coupons/{id}/publish", orderHandler.PublishCoupon).Methods("PUT")

	// Coupon endpoints
	api.HandleFunc("/coupons/validate", orderHandler.ValidateCoupon).Methods("POST")
	api.HandleFunc("/coupons", orderHandler.GetActiveCoupons).Methods("GET")

	// Payment endpoints (MercadoPago)
	api.HandleFunc("/payments/create", paymentHandler.CreatePayment).Methods("POST")
	api.HandleFunc("/payments/public-key", paymentHandler.GetPublicKey).Methods("GET")
	api.HandleFunc("/webhooks/mercadopago", paymentHandler.WebhookMercadoPago).Methods("POST")

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8082"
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
		logger.Info("Order service listening on port:", port)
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
