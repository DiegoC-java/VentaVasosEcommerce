package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/tu-org/VentaVasosEcommerce/Servicios/notification-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type NotificationHandler struct {
	service *services.NotificationService
}

func NewNotificationHandler(service *services.NotificationService) *NotificationHandler {
	return &NotificationHandler{
		service: service,
	}
}

func (h *NotificationHandler) SendEmail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		To      string `json:"to"`
		Subject string `json:"subject"`
		Body    string `json:"body"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.To == "" || req.Subject == "" || req.Body == "" {
		response.BadRequest(w, "Missing required fields: to, subject, body")
		return
	}

	if err := h.service.SendEmail(ctx, req.To, req.Subject, req.Body); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Email sent"})
}

func (h *NotificationHandler) SendSMS(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		To   string `json:"to"`
		Body string `json:"body"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.To == "" || req.Body == "" {
		response.BadRequest(w, "Missing required fields: to, body")
		return
	}

	if err := h.service.SendSMS(ctx, req.To, req.Body); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "SMS sent"})
}

func (h *NotificationHandler) SendPush(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		To    string `json:"to"`
		Title string `json:"title"`
		Body  string `json:"body"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.To == "" || req.Title == "" || req.Body == "" {
		response.BadRequest(w, "Missing required fields: to, title, body")
		return
	}

	if err := h.service.SendPush(ctx, req.To, req.Title, req.Body); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Push notification queued"})
}
