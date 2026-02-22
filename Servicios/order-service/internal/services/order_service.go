package services

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
)

type OrderService struct {
	repo  *repository.OrderRepository
	redis *redis.Client
}

func NewOrderService(repo *repository.OrderRepository, redis *redis.Client) *OrderService {
	return &OrderService{
		repo:  repo,
		redis: redis,
	}
}

func (s *OrderService) CreateOrder(ctx context.Context, userID int, deliveryAddress string, lat, lng float64) (*models.Order, error) {
	// Get cart
	cart, err := s.repo.GetCart(ctx, userID)
	if err != nil {
		return nil, err
	}

	items, ok := cart["items"].([]interface{})
	if !ok || len(items) == 0 {
		return nil, fmt.Errorf("cart is empty")
	}

	// Calculate total and prepare order items
	var total float64
	var orderItems []models.OrderItem
	for _, item := range items {
		itemMap := item.(map[string]interface{})
		productID := int(itemMap["product_id"].(float64))
		quantity := int(itemMap["quantity"].(float64))
		price := itemMap["price"].(float64)

		total += price * float64(quantity)
		orderItems = append(orderItems, models.OrderItem{
			ProductID: productID,
			Quantity:  quantity,
			UnitPrice: price,
		})
	}

	// Create order
	order := &models.Order{
		UserID:        userID,
		TotalAmount:   total,
		Status:        "PENDING",
		PaymentStatus: "PENDING",
		Region:        "Metropolitana", // Default region
	}

	// Retry logic for deadlocks
	maxRetries := 3
	for attempt := 1; attempt <= maxRetries; attempt++ {
		err := s.repo.CreateOrder(ctx, order, orderItems)
		if err == nil {
			// Success!
			logger.WithFields(logrus.Fields{
				"order_id":     order.ID,
				"order_number": order.OrderNumber,
				"user_id":      userID,
				"total":        total,
			}).Info("Order created successfully")
			return order, nil
		}

		// Check if it's a deadlock error
		if isDeadlockError(err) && attempt < maxRetries {
			logger.WithFields(logrus.Fields{
				"attempt": attempt,
				"error":   err.Error(),
			}).Warn("Deadlock detected, retrying...")

			// Exponential backoff: 10ms, 20ms, 40ms
			time.Sleep(time.Duration(10*attempt) * time.Millisecond)
			continue
		}

		// Not a deadlock or max retries reached
		logger.Error("Failed to create order:", err)
		return nil, err
	}

	return nil, fmt.Errorf("failed to create order after %d attempts", maxRetries)
}

// isDeadlockError checks if the error is a PostgreSQL deadlock
func isDeadlockError(err error) bool {
	if err == nil {
		return false
	}
	errMsg := err.Error()
	// PostgreSQL deadlock error codes: 40P01 (deadlock_detected) or 40001 (serialization_failure)
	return strings.Contains(errMsg, "40P01") ||
		strings.Contains(errMsg, "40001") ||
		strings.Contains(errMsg, "deadlock")
}

func (s *OrderService) GetOrder(ctx context.Context, id int) (*models.Order, []models.OrderItem, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *OrderService) GetUserOrders(ctx context.Context, userID int) ([]models.Order, error) {
	return s.repo.GetByUserID(ctx, userID)
}

func (s *OrderService) ProcessPayment(ctx context.Context, orderID int, paymentMethod string) (string, error) {
	// Get order
	order, _, err := s.repo.GetByID(ctx, orderID)
	if err != nil {
		return "", err
	}

	if order.PaymentStatus != "PENDING" {
		return "", fmt.Errorf("order payment is not pending")
	}

	// Mock Webpay integration (replace with real SDK)
	paymentURL := fmt.Sprintf("https://webpay.cl/pay?order=%s&amount=%.0f", order.OrderNumber, order.TotalAmount)

	logger.WithFields(logrus.Fields{
		"order_id":    orderID,
		"amount":      order.TotalAmount,
		"payment_url": paymentURL,
	}).Info("Payment initiated")

	return paymentURL, nil
}

func (s *OrderService) HandleWebpayWebhook(ctx context.Context, orderNumber, status string) error {
	// In production, validate webhook signature
	// Update order status based on webhook

	logger.WithFields(logrus.Fields{
		"order_number": orderNumber,
		"status":       status,
	}).Info("Webpay webhook received")

	// TODO: Find order by order_number and update status

	return nil
}

// Cart operations
func (s *OrderService) AddToCart(ctx context.Context, userID, productID int, quantity int, price float64) error {
	cart, err := s.repo.GetCart(ctx, userID)
	if err != nil {
		return err
	}

	items, ok := cart["items"].([]interface{})
	if !ok {
		items = []interface{}{}
	}

	// Check if product already in cart
	found := false
	for i, item := range items {
		itemMap := item.(map[string]interface{})
		if int(itemMap["product_id"].(float64)) == productID {
			itemMap["quantity"] = int(itemMap["quantity"].(float64)) + quantity
			items[i] = itemMap
			found = true
			break
		}
	}

	if !found {
		items = append(items, map[string]interface{}{
			"product_id": productID,
			"quantity":   quantity,
			"price":      price,
		})
	}

	// Recalculate total
	var total float64
	for _, item := range items {
		itemMap := item.(map[string]interface{})
		total += itemMap["price"].(float64) * float64(int(itemMap["quantity"].(float64)))
	}

	cart["items"] = items
	cart["total"] = total
	cart["updated_at"] = time.Now().Unix()

	return s.repo.SaveCart(ctx, userID, cart)
}

func (s *OrderService) GetCart(ctx context.Context, userID int) (map[string]interface{}, error) {
	return s.repo.GetCart(ctx, userID)
}

func (s *OrderService) RemoveFromCart(ctx context.Context, userID, productID int) error {
	cart, err := s.repo.GetCart(ctx, userID)
	if err != nil {
		return err
	}

	items, ok := cart["items"].([]interface{})
	if !ok {
		return nil
	}

	// Remove product
	newItems := []interface{}{}
	for _, item := range items {
		itemMap := item.(map[string]interface{})
		if int(itemMap["product_id"].(float64)) != productID {
			newItems = append(newItems, item)
		}
	}

	// Recalculate total
	var total float64
	for _, item := range newItems {
		itemMap := item.(map[string]interface{})
		total += itemMap["price"].(float64) * float64(int(itemMap["quantity"].(float64)))
	}

	cart["items"] = newItems
	cart["total"] = total

	return s.repo.SaveCart(ctx, userID, cart)
}
