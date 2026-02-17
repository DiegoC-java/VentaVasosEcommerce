package services

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type NotificationService struct {
	email *EmailService
	sms   *SMSService
	redis *redis.Client
}

type NotificationRequest struct {
	Type      string                 `json:"type"` // email, sms, push
	To        string                 `json:"to"`
	Subject   string                 `json:"subject,omitempty"`
	Body      string                 `json:"body"`
	Template  string                 `json:"template,omitempty"`
	Variables map[string]interface{} `json:"variables,omitempty"`
	Priority  string                 `json:"priority,omitempty"` // high, normal, low
}

func NewNotificationService(email *EmailService, sms *SMSService, redis *redis.Client) *NotificationService {
	return &NotificationService{
		email: email,
		sms:   sms,
		redis: redis,
	}
}

func (s *NotificationService) SendEmail(ctx context.Context, to, subject, body string) error {
	return s.email.Send(ctx, to, subject, body)
}

func (s *NotificationService) SendSMS(ctx context.Context, to, body string) error {
	return s.sms.Send(ctx, to, body)
}

func (s *NotificationService) SendPush(ctx context.Context, to, title, body string) error {
	// TODO: Implement FCM integration
	logger.WithFields(logrus.Fields{
		"to":    to,
		"title": title,
		"body":  body,
	}).Info("Push notification queued")
	return nil
}

// QueueNotification adds a notification to Redis queue
func (s *NotificationService) QueueNotification(ctx context.Context, req *NotificationRequest) error {
	data, err := json.Marshal(req)
	if err != nil {
		return err
	}

	queue := "notifications:queue"
	if req.Priority == "high" {
		queue = "notifications:queue:high"
	}

	return s.redis.LPush(ctx, queue, data).Err()
}

// StartQueueConsumer processes notifications from Redis queue
func (s *NotificationService) StartQueueConsumer() {
	ctx := context.Background()
	logger.Info("Notification queue consumer started")

	for {
		// Process high priority first, then normal
		result, err := s.redis.BRPop(ctx, 5*time.Second, "notifications:queue:high", "notifications:queue").Result()
		if err == redis.Nil {
			continue
		}
		if err != nil {
			logger.Error("Failed to pop from queue:", err)
			time.Sleep(1 * time.Second)
			continue
		}

		// result[0] is queue name, result[1] is data
		var req NotificationRequest
		if err := json.Unmarshal([]byte(result[1]), &req); err != nil {
			logger.Error("Failed to unmarshal notification:", err)
			continue
		}

		s.processNotification(ctx, &req)
	}
}

func (s *NotificationService) processNotification(ctx context.Context, req *NotificationRequest) {
	var err error

	switch req.Type {
	case "email":
		err = s.email.Send(ctx, req.To, req.Subject, req.Body)
	case "sms":
		err = s.sms.Send(ctx, req.To, req.Body)
	case "push":
		err = s.SendPush(ctx, req.To, req.Subject, req.Body)
	default:
		logger.Error("Unknown notification type:", req.Type)
		return
	}

	if err != nil {
		logger.WithFields(logrus.Fields{
			"type": req.Type,
			"to":   req.To,
		}).Error("Failed to send notification:", err)

		// Retry logic (simple - push back to queue)
		if req.Priority != "low" {
			req.Priority = "low"
			s.QueueNotification(ctx, req)
		}
	} else {
		logger.WithFields(logrus.Fields{
			"type": req.Type,
			"to":   req.To,
		}).Info("Notification sent successfully")
	}
}

// Helper methods for common notification patterns
func (s *NotificationService) NotifyOrderConfirmed(ctx context.Context, email, orderNumber string, totalCLP float64) error {
	subject := fmt.Sprintf("Orden #%s Confirmada", orderNumber)
	body := fmt.Sprintf(`
		¡Hola!
		
		Tu orden #%s ha sido confirmada exitosamente.
		Total: $%.0f CLP
		
		Te notificaremos cuando sea despachada.
		
		¡Gracias por tu compra!
		VentaVasos Team
	`, orderNumber, totalCLP)

	return s.email.Send(ctx, email, subject, body)
}

func (s *NotificationService) NotifyShipmentDispatched(ctx context.Context, email, orderNumber, trackingURL string) error {
	subject := fmt.Sprintf("Orden #%s Despachada", orderNumber)
	body := fmt.Sprintf(`
		¡Tu orden está en camino!
		
		Orden: #%s
		Estado: En tránsito
		
		Rastrea tu pedido en tiempo real:
		%s
		
		VentaVasos Team
	`, orderNumber, trackingURL)

	return s.email.Send(ctx, email, subject, body)
}
