package services

import (
	"context"
	"fmt"
	"os"

	"github.com/sendgrid/sendgrid-go"
	"github.com/sendgrid/sendgrid-go/helpers/mail"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type EmailService struct {
	apiKey    string
	fromEmail string
	fromName  string
	mockMode  bool
}

func NewEmailService() *EmailService {
	apiKey := os.Getenv("SENDGRID_API_KEY")
	fromEmail := os.Getenv("FROM_EMAIL")
	fromName := os.Getenv("FROM_NAME")

	if fromEmail == "" {
		fromEmail = "noreply@ventavasos.cl"
	}
	if fromName == "" {
		fromName = "VentaVasos"
	}

	// Mock mode if no API key
	mockMode := apiKey == ""

	return &EmailService{
		apiKey:    apiKey,
		fromEmail: fromEmail,
		fromName:  fromName,
		mockMode:  mockMode,
	}
}

func (s *EmailService) Send(ctx context.Context, to, subject, body string) error {
	if s.mockMode {
		logger.WithFields(logrus.Fields{
			"to":      to,
			"subject": subject,
		}).Info("[MOCK] Email would be sent")
		return nil
	}

	from := mail.NewEmail(s.fromName, s.fromEmail)
	toEmail := mail.NewEmail("", to)
	message := mail.NewSingleEmail(from, subject, toEmail, body, body)

	client := sendgrid.NewSendClient(s.apiKey)
	response, err := client.Send(message)
	if err != nil {
		return err
	}

	if response.StatusCode >= 400 {
		return fmt.Errorf("sendgrid error: %d - %s", response.StatusCode, response.Body)
	}

	logger.WithFields(logrus.Fields{
		"to":          to,
		"subject":     subject,
		"status_code": response.StatusCode,
	}).Info("Email sent via SendGrid")

	return nil
}
