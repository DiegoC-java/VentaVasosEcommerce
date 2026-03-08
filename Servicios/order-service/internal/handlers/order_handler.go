package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type OrderHandler struct {
	service *services.OrderService
}

func NewOrderHandler(service *services.OrderService) *OrderHandler {
	return &OrderHandler{
		service: service,
	}
}

func (h *OrderHandler) GetCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	cart, err := h.service.GetCart(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get cart")
		return
	}

	response.Success(w, cart)
}

func (h *OrderHandler) AddToCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		ProductID int     `json:"product_id"`
		Quantity  int     `json:"quantity"`
		Price     float64 `json:"price"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.ProductID <= 0 || req.Quantity <= 0 || req.Price <= 0 {
		response.BadRequest(w, "Invalid product_id, quantity or price")
		return
	}

	if err := h.service.AddToCart(ctx, userID, req.ProductID, req.Quantity, req.Price); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Added to cart"})
}

func (h *OrderHandler) RemoveFromCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["product_id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	if err := h.service.RemoveFromCart(ctx, userID, productID); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Removed from cart"})
}

func (h *OrderHandler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		DeliveryAddress string  `json:"delivery_address"`
		Latitude        float64 `json:"latitude"`
		Longitude       float64 `json:"longitude"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.DeliveryAddress == "" || req.Latitude == 0 || req.Longitude == 0 {
		response.BadRequest(w, "Missing required fields: delivery_address, latitude, longitude")
		return
	}

	order, err := h.service.CreateOrder(ctx, userID, req.DeliveryAddress, req.Latitude, req.Longitude)
	if err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Created(w, order)
}

func (h *OrderHandler) GetOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	order, items, err := h.service.GetOrder(ctx, id)
	if err != nil {
		response.NotFound(w, "Order not found")
		return
	}

	result := map[string]interface{}{
		"order": order,
		"items": items,
	}

	response.Success(w, result)
}

func (h *OrderHandler) GetUserOrders(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	userID, err := strconv.Atoi(vars["user_id"])
	if err != nil {
		response.BadRequest(w, "Invalid user ID")
		return
	}

	orders, err := h.service.GetUserOrders(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get orders")
		return
	}

	response.Success(w, orders)
}

func (h *OrderHandler) ProcessPayment(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		PaymentMethod string `json:"payment_method"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	paymentURL, err := h.service.ProcessPayment(ctx, id, req.PaymentMethod)
	if err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{
		"payment_url": paymentURL,
		"status":      "redirect_required",
	})
}

func (h *OrderHandler) WebpayWebhook(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		OrderNumber string `json:"order_number"`
		Status      string `json:"status"`
		Signature   string `json:"signature"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid webhook payload")
		return
	}

	if err := h.service.HandleWebpayWebhook(ctx, req.OrderNumber, req.Status); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Webhook processed"})
}

// Admin handlers
func (h *OrderHandler) GetAllOrders(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	orders, err := h.service.GetAllOrders(ctx)
	if err != nil {
		response.InternalError(w, "Failed to get orders")
		return
	}

	response.Success(w, orders)
}

func (h *OrderHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		Status string `json:"status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.Status == "" {
		response.BadRequest(w, "Status is required")
		return
	}

	if err := h.service.UpdateOrderStatus(ctx, id, req.Status); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Order status updated"})
}

func (h *OrderHandler) UpdatePaymentStatus(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		PaymentStatus string `json:"payment_status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.PaymentStatus == "" {
		response.BadRequest(w, "Payment status is required")
		return
	}

	if err := h.service.UpdatePaymentStatus(ctx, id, req.PaymentStatus); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Payment status updated"})
}

func (h *OrderHandler) GetSalesReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// Parse query parameters for date range
	startDateStr := r.URL.Query().Get("start_date")
	endDateStr := r.URL.Query().Get("end_date")

	var startDate, endDate time.Time
	var err error

	if startDateStr != "" {
		startDate, err = time.Parse("2006-01-02", startDateStr)
		if err != nil {
			response.BadRequest(w, "Invalid start_date format (use YYYY-MM-DD)")
			return
		}
	}

	if endDateStr != "" {
		endDate, err = time.Parse("2006-01-02", endDateStr)
		if err != nil {
			response.BadRequest(w, "Invalid end_date format (use YYYY-MM-DD)")
			return
		}
	}

	report, err := h.service.GetSalesReport(ctx, startDate, endDate)
	if err != nil {
		response.InternalError(w, "Failed to generate sales report")
		return
	}

	response.Success(w, report)
}
