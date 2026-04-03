package handlers

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type PaymentHandler struct {
	orderRepo      *repository.OrderRepository
	paymentService *services.PaymentService
}

func NewPaymentHandler(orderRepo *repository.OrderRepository, paymentService *services.PaymentService) *PaymentHandler {
	return &PaymentHandler{
		orderRepo:      orderRepo,
		paymentService: paymentService,
	}
}

type CreatePaymentRequest struct {
	OrderID int `json:"order_id"`
}

type PaymentResponse struct {
	CheckoutURL string `json:"checkout_url"`
	PaymentID   string `json:"payment_id"`
	PublicKey   string `json:"public_key"`
}

func (h *PaymentHandler) CreatePayment(w http.ResponseWriter, r *http.Request) {
	var req CreatePaymentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.OrderID == 0 {
		response.BadRequest(w, "order_id is required")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	order, _, err := h.orderRepo.GetByID(ctx, req.OrderID)
	if err != nil {
		logger.Error("Failed to get order:", err)
		response.NotFound(w, "Order not found")
		return
	}

	if order.PaymentStatus == "PAID" {
		response.BadRequest(w, "Order already paid")
		return
	}

	orderItems, err := h.orderRepo.GetOrderItems(ctx, req.OrderID)
	if err != nil {
		logger.Error("Failed to get order items:", err)
		response.InternalError(w, "Failed to get order items")
		return
	}

	var mpItems []services.MPItem
	for _, item := range orderItems {
		mpItems = append(mpItems, services.MPItem{
			Title:      item.ProductName,
			Quantity:   item.Quantity,
			UnitPrice:  item.UnitPrice,
			CurrencyID: "CLP",
		})
	}

	preference, err := h.paymentService.CreatePreference(
		ctx,
		order.OrderNumber,
		mpItems,
		order.TotalAmount,
		"", // Email se obtendría del user
	)
	if err != nil {
		logger.Error("Failed to create MercadoPago preference:", err)
		response.InternalError(w, "Failed to create payment")
		return
	}

	checkoutURL := preference.SandboxInitPoint
	if os.Getenv("MERCADOPAGO_ENV") == "production" {
		checkoutURL = preference.InitPoint
	}

	err = h.orderRepo.UpdatePaymentID(ctx, req.OrderID, preference.ID)
	if err != nil {
		logger.Error("Failed to update payment ID:", err)
	}

	paymentResp := PaymentResponse{
		CheckoutURL: checkoutURL,
		PaymentID:   preference.ID,
		PublicKey:   h.paymentService.GetPublicKey(),
	}

	response.Success(w, paymentResp)
}

func (h *PaymentHandler) WebhookMercadoPago(w http.ResponseWriter, r *http.Request) {
	if !h.paymentService.ValidateWebhookSignature(map[string]string{
		"x-signature":  r.Header.Get("x-signature"),
		"x-request-id": r.Header.Get("x-request-id"),
	}, r.URL.Query()) {
		logger.Warn("Rejected MercadoPago webhook due to invalid signature")
		w.WriteHeader(http.StatusOK)
		return
	}

	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		logger.Error("Failed to read webhook body:", err)
		w.WriteHeader(http.StatusOK)
		return
	}

	var notification map[string]interface{}
	if err := json.Unmarshal(bodyBytes, &notification); err != nil {
		logger.Error("Failed to decode webhook:", err)
		w.WriteHeader(http.StatusOK)
		return
	}

	logger.WithFields(notification).Info("MercadoPago webhook received")

	notifType, ok := notification["type"].(string)
	if !ok || notifType != "payment" {
		w.WriteHeader(http.StatusOK)
		return
	}

	paymentID, err := h.paymentService.ParseWebhookPaymentID(bodyBytes, r.URL.Query())
	if err != nil {
		logger.Error("Failed to parse payment ID from webhook:", err)
		w.WriteHeader(http.StatusOK)
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	payment, err := h.paymentService.GetPaymentInfo(ctx, paymentID)
	if err != nil {
		logger.Error("Failed to get payment info:", err)
		w.WriteHeader(http.StatusOK)
		return
	}

	if payment.Status == "approved" {
		err = h.orderRepo.UpdatePaymentStatusByOrderNumber(ctx, payment.ExternalReference, "PAID", paymentID)
		if err != nil {
			logger.Error("Failed to update order payment status:", err)
		} else {
			logger.Info("Order payment updated to PAID:", payment.ExternalReference)
		}
	} else if payment.Status == "rejected" || payment.Status == "cancelled" {
		err = h.orderRepo.UpdatePaymentStatusByOrderNumber(ctx, payment.ExternalReference, "FAILED", paymentID)
		if err != nil {
			logger.Error("Failed to update order payment status:", err)
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *PaymentHandler) GetPublicKey(w http.ResponseWriter, r *http.Request) {
	publicKey := h.paymentService.GetPublicKey()
	response.Success(w, map[string]string{
		"public_key":  publicKey,
		"environment": os.Getenv("MERCADOPAGO_ENV"),
	})
}
