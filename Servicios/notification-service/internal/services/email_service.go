package services

import (
	"context"
	"fmt"
	"os"

	"github.com/resend/resend-go/v3"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type EmailService struct {
	apiKey    string
	fromEmail string
	fromName  string
	mockMode  bool
	client    *resend.Client
}

func NewEmailService() *EmailService {
	apiKey := os.Getenv("RESEND_API_KEY")
	fromEmail := os.Getenv("RESEND_FROM_EMAIL")
	fromName := os.Getenv("RESEND_FROM_NAME")

	if fromEmail == "" {
		fromEmail = "noreply@chakanaglass.cl"
	}
	if fromName == "" {
		fromName = "ChaKana Glass"
	}

	mockMode := apiKey == "" || apiKey == "re_your_resend_api_key"
	if mockMode {
		logger.Warn("RESEND_API_KEY no configurado — los emails solo se simularán (mock mode). Configura la variable para enviar emails reales.")
	}

	return &EmailService{
		apiKey:    apiKey,
		fromEmail: fromEmail,
		fromName:  fromName,
		mockMode:  mockMode,
		client:    resend.NewClient(apiKey),
	}
}

func (s *EmailService) Send(ctx context.Context, to, subject, body string) error {
	if s.mockMode {
		logger.WithFields(logrus.Fields{
			"to":       to,
			"subject":  subject,
			"provider": "resend",
		}).Info("[MOCK] Email would be sent (configure RESEND_API_KEY to send real emails)")
		return nil
	}

	from := fmt.Sprintf("%s <%s>", s.fromName, s.fromEmail)
	params := &resend.SendEmailRequest{
		From:    from,
		To:      []string{to},
		Subject: subject,
		Html:    body,
		Text:    body,
	}

	resp, err := s.client.Emails.SendWithContext(ctx, params)
	if err != nil {
		return fmt.Errorf("failed to send email via resend sdk: %w", err)
	}

	logger.WithFields(logrus.Fields{
		"to":       to,
		"subject":  subject,
		"email_id": resp.Id,
		"provider": "resend",
	}).Info("Email sent successfully via official Resend SDK")

	return nil
}

func (s *EmailService) SendOrderConfirmation(ctx context.Context, to, subject, htmlTemplate string) error {
	return s.Send(ctx, to, subject, htmlTemplate)
}
