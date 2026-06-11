package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/jung-kurt/gofpdf"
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

type ManualOrderItemInput struct {
	SKU       string
	Quantity  int
	UnitPrice *float64
}

func NewOrderService(repo *repository.OrderRepository, redis *redis.Client) *OrderService {
	return &OrderService{
		repo:  repo,
		redis: redis,
	}
}

func (s *OrderService) CreateOrder(ctx context.Context, userID int, deliveryAddress string, lat, lng float64, couponCode string) (*models.Order, error) {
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
	var subtotal float64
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

		subtotal += price * float64(quantity)
		orderItems = append(orderItems, models.OrderItem{
			ProductID: productID,
			Quantity:  quantity,
			UnitPrice: price,
		})
	}

	if len(orderItems) == 0 {
		return nil, fmt.Errorf("no valid items in cart")
	}

	productIDs := make([]int, 0, len(orderItems))
	for _, item := range orderItems {
		productIDs = append(productIDs, item.ProductID)
	}

	// Apply coupon if provided
	var discount float64
	var couponPtr *string
	if couponCode != "" {
		coupon, discountAmount, err := s.ValidateCoupon(ctx, couponCode, userID, subtotal, productIDs)
		if err != nil {
			logger.Error("Failed to validate coupon:", err)
		} else {
			discount = discountAmount
			couponPtr = &coupon.Code
		}
	}

	totalAmount := subtotal - discount

	// Create order model
	order := &models.Order{
		UserID:          userID,
		TotalAmount:     totalAmount,
		DiscountAmount:  discount,
		CouponCode:      couponPtr,
		Status:          "PENDING",
		PaymentStatus:   "PENDING",
		Region:          "Metropolitana",
		DeliveryAddress: deliveryAddress,
	}

	if err := s.repo.CreateOrder(ctx, order, orderItems); err != nil {
		logger.Error("Failed to create order:", err)
		return nil, err
	}

	// If coupon was used, record the usage
	if couponPtr != nil && discount > 0 {
		if coupon, discountAmount, err := s.ValidateCoupon(ctx, *couponPtr, userID, subtotal, productIDs); err == nil {
			_ = s.repo.ApplyCoupon(ctx, coupon.ID, userID, order.ID, discountAmount)
		}
	}

	logger.WithFields(logrus.Fields{
		"order_id":     order.ID,
		"order_number": order.OrderNumber,
		"user_id":      userID,
		"discount":     discount,
		"coupon_code":  couponCode,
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

func (s *OrderService) GetAllOrdersPaginated(ctx context.Context, page, limit int, status string) ([]*models.Order, int, error) {
	return s.repo.GetAllOrdersPaginated(ctx, page, limit, status)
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

func (s *OrderService) UpdateOrderAdmin(ctx context.Context, orderID int, deliveryAddress, region string) error {
	if strings.TrimSpace(deliveryAddress) == "" {
		return fmt.Errorf("delivery_address is required")
	}
	if strings.TrimSpace(region) == "" {
		region = "Metropolitana"
	}

	return s.repo.UpdateOrderAdmin(ctx, orderID, deliveryAddress, region)
}

func (s *OrderService) DeleteOrderAdmin(ctx context.Context, orderID int) error {
	if err := s.repo.DeleteOrderAdmin(ctx, orderID); err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "foreign key") {
			return fmt.Errorf("cannot delete order with shipment/related records")
		}
		return err
	}

	return nil
}

func (s *OrderService) CreateManualOrder(ctx context.Context, userID int, deliveryAddress, region string, items []ManualOrderItemInput) (*models.Order, error) {
	if userID <= 0 {
		return nil, fmt.Errorf("user_id is required")
	}
	if strings.TrimSpace(deliveryAddress) == "" {
		return nil, fmt.Errorf("delivery_address is required")
	}
	if len(items) == 0 {
		return nil, fmt.Errorf("at least one item is required")
	}

	if strings.TrimSpace(region) == "" {
		region = "Metropolitana"
	}

	resolvedItems := make([]models.OrderItem, 0, len(items))
	totalAmount := 0.0
	for i := range items {
		sku := strings.TrimSpace(items[i].SKU)
		if sku == "" {
			return nil, fmt.Errorf("sku is required in item %d", i+1)
		}
		if items[i].Quantity <= 0 {
			return nil, fmt.Errorf("invalid quantity in item %d", i+1)
		}

		productID, basePrice, err := s.repo.GetProductBySKU(ctx, sku)
		if err != nil {
			return nil, fmt.Errorf("sku no encontrado en item %d: %s", i+1, sku)
		}

		unitPrice := basePrice
		if items[i].UnitPrice != nil && *items[i].UnitPrice > 0 {
			unitPrice = *items[i].UnitPrice
		}

		resolvedItems = append(resolvedItems, models.OrderItem{
			ProductID: productID,
			Quantity:  items[i].Quantity,
			UnitPrice: unitPrice,
		})

		totalAmount += float64(items[i].Quantity) * unitPrice
	}

	order := &models.Order{
		UserID:          userID,
		TotalAmount:     totalAmount,
		DiscountAmount:  0,
		Status:          "PENDING",
		PaymentStatus:   "PENDING",
		Region:          region,
		DeliveryAddress: deliveryAddress,
	}

	if err := s.repo.CreateManualOrder(ctx, order, resolvedItems); err != nil {
		return nil, err
	}

	return order, nil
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

func (s *OrderService) GenerateOrdersPDF(orders []*models.Order) ([]byte, error) {
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.AddPage()

	pdf.SetFont("Arial", "B", 16)
	pdf.Cell(0, 10, "Reporte de Ordenes - VentaVasos")
	pdf.Ln(12)

	pdf.SetFont("Arial", "", 10)
	pdf.Cell(0, 6, fmt.Sprintf("Generado: %s", time.Now().Format("02/01/2006 15:04")))
	pdf.Ln(10)

	pdf.SetFont("Arial", "B", 9)
	pdf.SetFillColor(230, 230, 230)
	pdf.CellFormat(20, 8, "ID", "1", 0, "C", true, 0, "")
	pdf.CellFormat(50, 8, "Numero Orden", "1", 0, "C", true, 0, "")
	pdf.CellFormat(30, 8, "Total (CLP)", "1", 0, "C", true, 0, "")
	pdf.CellFormat(30, 8, "Estado", "1", 0, "C", true, 0, "")
	pdf.CellFormat(30, 8, "Pago", "1", 0, "C", true, 0, "")
	pdf.CellFormat(30, 8, "Fecha", "1", 1, "C", true, 0, "")

	pdf.SetFont("Arial", "", 8)
	for _, order := range orders {
		pdf.CellFormat(20, 7, fmt.Sprintf("%d", order.ID), "1", 0, "C", false, 0, "")
		pdf.CellFormat(50, 7, order.OrderNumber, "1", 0, "L", false, 0, "")
		pdf.CellFormat(30, 7, fmt.Sprintf("$%.2f", order.TotalAmount), "1", 0, "R", false, 0, "")
		pdf.CellFormat(30, 7, order.Status, "1", 0, "C", false, 0, "")
		pdf.CellFormat(30, 7, order.PaymentStatus, "1", 0, "C", false, 0, "")
		pdf.CellFormat(30, 7, order.CreatedAt.Format("02/01/06"), "1", 1, "C", false, 0, "")
	}

	pdf.Ln(10)
	pdf.SetFont("Arial", "B", 10)

	var totalAmount float64
	for _, order := range orders {
		totalAmount += order.TotalAmount
	}

	pdf.Cell(0, 8, fmt.Sprintf("Total de ordenes: %d", len(orders)))
	pdf.Ln(6)
	pdf.Cell(0, 8, fmt.Sprintf("Monto total: $%.2f CLP", totalAmount))

	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, err
	}

	return buf.Bytes(), nil
}

// Coupon operations
func (s *OrderService) ValidateCoupon(ctx context.Context, code string, userID int, subtotal float64, productIDs []int) (*models.Coupon, float64, error) {
	coupon, err := s.repo.ValidateCoupon(ctx, code, userID, subtotal, productIDs)
	if err != nil {
		return nil, 0, err
	}

	discount := s.repo.CalculateDiscount(coupon, subtotal)

	logger.WithFields(logrus.Fields{
		"coupon_code":   coupon.Code,
		"user_id":       userID,
		"subtotal":      subtotal,
		"discount":      discount,
		"discount_type": coupon.DiscountType,
	}).Info("Coupon validated successfully")

	return coupon, discount, nil
}

func (s *OrderService) ApplyCoupon(ctx context.Context, couponID, userID, orderID int, discountApplied float64) error {
	return s.repo.ApplyCoupon(ctx, couponID, userID, orderID, discountApplied)
}

func (s *OrderService) GetActiveCoupons(ctx context.Context) ([]models.Coupon, error) {
	return s.repo.GetActiveCoupons(ctx)
}

func (s *OrderService) GetAllCoupons(ctx context.Context) ([]models.Coupon, error) {
	return s.repo.GetAllCoupons(ctx)
}

func (s *OrderService) CreateCoupon(ctx context.Context, coupon *models.Coupon) error {
	return s.repo.CreateCoupon(ctx, coupon)
}

func (s *OrderService) DeleteCouponByID(ctx context.Context, id int) error {
	return s.repo.DeleteCouponByID(ctx, id)
}

func (s *OrderService) DeleteAllCoupons(ctx context.Context) (int64, error) {
	return s.repo.DeleteAllCoupons(ctx)
}

func (s *OrderService) SetCouponPublic(ctx context.Context, id int, isPublic bool) error {
	return s.repo.SetCouponPublic(ctx, id, isPublic)
}
