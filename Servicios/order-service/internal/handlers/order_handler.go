package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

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
	userID, _ := strconv.Atoi(r.Header.Get("X-User-ID"))

	cart, err := h.service.GetCart(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get cart")
		return
	}

	response.Success(w, cart)
}

func (h *OrderHandler) AddToCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, _ := strconv.Atoi(r.Header.Get("X-User-ID"))

	var req struct {
		ProductID int     `json:"product_id"`
		Quantity  int     `json:"quantity"`
		Price     float64 `json:"price"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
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
	userID, _ := strconv.Atoi(r.Header.Get("X-User-ID"))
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
	userID, _ := strconv.Atoi(r.Header.Get("X-User-ID"))

	var req struct {
		DeliveryAddress string  `json:"delivery_address"`
		Latitude        float64 `json:"latitude"`
		Longitude       float64 `json:"longitude"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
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
