package services

import (
	"context"
	"encoding/json"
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
		itemMap, ok := item.(map[string]interface{})
		if !ok {
			continue
		}

		productIDVal, ok1 := itemMap["product_id"].(float64)
		quantityVal, ok2 := itemMap["quantity"].(float64)
		priceVal, ok3 := itemMap["price"].(float64)

		if !ok1 || !ok2 || !ok3 {
			continue
		}

		productID := int(productIDVal)
		quantity := int(quantityVal)
		price := priceVal

		total += price * float64(quantity)
		orderItems = append(orderItems, models.OrderItem{
			ProductID: productID,
			Quantity:  quantity,
			UnitPrice: price,
		})
	}

	if len(orderItems) == 0 {
		return nil, fmt.Errorf("no valid items in cart")
	}

	// Create order model
	order := &models.Order{
		UserID:          userID,
		TotalAmount:     total,
		Status:          "PENDING",
		PaymentStatus:   "PENDING",
		Region:          "Metropolitana",
		DeliveryAddress: deliveryAddress,
	}

	// The repository already handles retry logic for deadlocks
	if err := s.repo.CreateOrder(ctx, order, orderItems); err != nil {
		logger.Error("Failed to create order:", err)
		return nil, err
	}

	logger.WithFields(logrus.Fields{
		"order_id":     order.ID,
		"order_number": order.OrderNumber,
		"user_id":      userID,
	}).Info("Order created successfully")

	if email, err := s.repo.GetUserEmailByID(ctx, userID); err == nil && email != "" {
		s.enqueueEmailNotification(ctx, email,
			fmt.Sprintf("Orden #%s confirmada", order.OrderNumber),
			fmt.Sprintf("Tu orden #%s fue creada exitosamente. Total: $%.0f CLP", order.OrderNumber, order.TotalAmount),
		)
	}

	return order, nil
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

	var orderStatus string
	var paymentStatus string

	// Basic mapping of webpay status to our internal states
	switch status {
	case "AUTHORIZED":
		orderStatus = "CONFIRMED"
		paymentStatus = "APPROVED"
	case "REJECTED", "FAILED":
		orderStatus = "CANCELLED"
		paymentStatus = "REJECTED"
	default:
		orderStatus = "PENDING"
		paymentStatus = "PENDING"
	}

	err := s.repo.UpdateStatusByOrderNumber(ctx, orderNumber, orderStatus, paymentStatus)
	if err != nil {
		logger.Error("Failed to update order status from webhook:", err)
		return err
	}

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
		itemMap, ok := item.(map[string]interface{})
		if !ok {
			continue
		}

		productIDVal, ok1 := itemMap["product_id"].(float64)
		quantityVal, ok2 := itemMap["quantity"].(float64)
		if !ok1 || !ok2 {
			continue
		}

		if int(productIDVal) == productID {
			itemMap["quantity"] = int(quantityVal) + quantity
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
		itemMap, ok := item.(map[string]interface{})
		if !ok {
			continue
		}

		priceVal, ok1 := itemMap["price"].(float64)
		quantityVal, ok2 := itemMap["quantity"].(float64)
		if !ok1 || !ok2 {
			continue
		}

		total += priceVal * float64(int(quantityVal))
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
		itemMap, ok := item.(map[string]interface{})
		if !ok {
			continue
		}

		productIDVal, ok1 := itemMap["product_id"].(float64)
		if !ok1 {
			continue
		}

		if int(productIDVal) != productID {
			newItems = append(newItems, item)
		}
	}

	// Recalculate total
	var total float64
	for _, item := range newItems {
		itemMap, ok := item.(map[string]interface{})
		if !ok {
			continue
		}

		priceVal, ok1 := itemMap["price"].(float64)
		quantityVal, ok2 := itemMap["quantity"].(float64)
		if !ok1 || !ok2 {
			continue
		}

		total += priceVal * float64(int(quantityVal))
	}

	cart["items"] = newItems
	cart["total"] = total

	return s.repo.SaveCart(ctx, userID, cart)
}

func (s *OrderService) ClearCart(ctx context.Context, userID int) error {
	return s.repo.ClearCart(ctx, userID)
}

// Admin operations
func (s *OrderService) GetAllOrders(ctx context.Context) ([]*models.Order, error) {
	return s.repo.GetAllOrders(ctx)
}

func (s *OrderService) UpdateOrderStatus(ctx context.Context, orderID int, status string) error {
	statusMap := map[string]string{
		"pending":    "PENDING",
		"confirmed":  "CONFIRMED",
		"processing": "CONFIRMED",
		"dispatched": "DISPATCHED",
		"shipped":    "DISPATCHED",
		"in_transit": "IN_TRANSIT",
		"delivered":  "DELIVERED",
		"cancelled":  "CANCELLED",
	}

	canonicalStatus, ok := statusMap[strings.ToLower(strings.TrimSpace(status))]
	if !ok {
		return fmt.Errorf("invalid status: %s", status)
	}

	if err := s.repo.UpdateOrderStatus(ctx, orderID, canonicalStatus); err != nil {
		return err
	}

	if email, orderNumber, _, err := s.repo.GetOrderNotificationData(ctx, orderID); err == nil && email != "" {
		s.enqueueEmailNotification(ctx, email,
			fmt.Sprintf("Actualización de orden #%s", orderNumber),
			fmt.Sprintf("Tu orden #%s cambió de estado a: %s", orderNumber, canonicalStatus),
		)
	}

	return nil

}

func (s *OrderService) UpdatePaymentStatus(ctx context.Context, orderID int, paymentStatus string) error {
	statusMap := map[string]string{
		"pending":   "PENDING",
		"approved":  "APPROVED",
		"completed": "APPROVED",
		"rejected":  "REJECTED",
		"failed":    "REJECTED",
		"refunded":  "REFUNDED",
	}

	canonicalStatus, ok := statusMap[strings.ToLower(strings.TrimSpace(paymentStatus))]
	if !ok {
		return fmt.Errorf("invalid payment status: %s", paymentStatus)
	}

	return s.repo.UpdatePaymentStatus(ctx, orderID, canonicalStatus)
}

func (s *OrderService) GetSalesReport(ctx context.Context, startDate, endDate time.Time) (map[string]interface{}, error) {
	if startDate.IsZero() {
		startDate = time.Now().AddDate(0, -1, 0) // Default: last month
	}
	if endDate.IsZero() {
		endDate = time.Now()
	}

	return s.repo.GetSalesReport(ctx, startDate, endDate)
}

func (s *OrderService) CancelOrder(ctx context.Context, orderID int, _reason string) error {
	order, _, err := s.repo.GetByID(ctx, orderID)
	if err != nil {
		return err
	}

	if order.Status == "DELIVERED" {
		return fmt.Errorf("cannot cancel delivered order")
	}

	paymentStatus := order.PaymentStatus
	if paymentStatus == "APPROVED" {
		paymentStatus = "REFUNDED"
	} else if paymentStatus == "PENDING" {
		paymentStatus = "REJECTED"
	}

	if err := s.repo.UpdateStatus(ctx, orderID, "CANCELLED", paymentStatus); err != nil {
		return err
	}

	if email, err := s.repo.GetUserEmailByID(ctx, order.UserID); err == nil && email != "" {
		s.enqueueEmailNotification(ctx, email,
			fmt.Sprintf("Orden #%s cancelada", order.OrderNumber),
			fmt.Sprintf("Tu orden #%s fue cancelada. Estado de pago: %s", order.OrderNumber, paymentStatus),
		)
	}

	return nil
}

func (s *OrderService) enqueueEmailNotification(ctx context.Context, to, subject, body string) {
	payload := map[string]interface{}{
		"type":     "email",
		"to":       to,
		"subject":  subject,
		"body":     body,
		"priority": "normal",
	}

	data, err := json.Marshal(payload)
	if err != nil {
		logger.Error("Failed to marshal notification payload:", err)
		return
	}

	if err := s.redis.LPush(ctx, "notifications:queue", data).Err(); err != nil {
		logger.Error("Failed to enqueue notification:", err)
	}
}
