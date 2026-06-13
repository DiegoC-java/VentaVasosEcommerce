package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type PaymentHandler struct {
	orderRepo      *repository.OrderRepository
	paymentService *services.PaymentService
	redis          *redis.Client
}

func NewPaymentHandler(orderRepo *repository.OrderRepository, paymentService *services.PaymentService, redisClient *redis.Client) *PaymentHandler {
	return &PaymentHandler{
		orderRepo:      orderRepo,
		paymentService: paymentService,
		redis:          redisClient,
	}
}

func (h *PaymentHandler) enqueueEmailNotification(ctx context.Context, to, subject, body string) {
	payload := map[string]interface{}{
		"type":     "email",
		"to":       to,
		"subject":  subject,
		"body":     body,
		"priority": "high",
	}
	data, err := json.Marshal(payload)
	if err != nil {
		logger.Error("Failed to marshal email notification:", err)
		return
	}
	if err := h.redis.LPush(ctx, "notifications:queue:high", data).Err(); err != nil {
		logger.Error("Failed to enqueue email notification:", err)
	}
}

func orderConfirmationHTML(orderNumber string, totalCLP float64) string {
	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Orden Confirmada</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%%;">

          <!-- Header -->
          <tr>
            <td style="background:#111827;padding:32px 40px;border-radius:8px 8px 0 0;text-align:center;">
              <span style="color:#FACC15;font-size:26px;font-weight:bold;letter-spacing:1px;">ChaKana Glass</span>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:40px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
              <h1 style="margin:0 0 8px;font-size:22px;color:#111827;">¡Pago confirmado!</h1>
              <p style="margin:0 0 32px;color:#6b7280;font-size:15px;">Tu pago fue procesado exitosamente. Aquí está el resumen de tu orden.</p>

              <!-- Order box -->
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:32px;">
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 4px;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;">Número de orden</p>
                    <p style="margin:0 0 20px;font-size:18px;font-weight:bold;color:#111827;">%s</p>
                    <p style="margin:0 0 4px;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;">Total pagado</p>
                    <p style="margin:0;font-size:24px;font-weight:bold;color:#FACC15;">$%.0f CLP</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;color:#374151;font-size:15px;">Tu pedido está siendo preparado. Te notificaremos cuando sea despachado.</p>
              <p style="margin:0;color:#6b7280;font-size:14px;">Si tienes alguna consulta, responde a este correo o contáctanos.</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#111827;padding:24px 40px;border-radius:0 0 8px 8px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:13px;">© 2026 ChaKana Glass — Copiapó, Atacama, Chile</p>
              <p style="margin:4px 0 0;color:#6b7280;font-size:12px;">Este correo fue enviado automáticamente, por favor no respondas directamente.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`, orderNumber, totalCLP)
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
			email, totalAmount, emailErr := h.orderRepo.GetOrderNotificationDataByOrderNumber(ctx, payment.ExternalReference)
			if emailErr == nil && email != "" {
				subject := fmt.Sprintf("Orden #%s confirmada — ChaKana Glass", payment.ExternalReference)
				body := orderConfirmationHTML(payment.ExternalReference, totalAmount)
				h.enqueueEmailNotification(ctx, email, subject, body)
			}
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
