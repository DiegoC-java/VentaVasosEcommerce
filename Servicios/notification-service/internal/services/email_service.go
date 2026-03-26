package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"

	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type EmailService struct {
	apiKey    string
	fromEmail string
	fromName  string
	mockMode  bool
	client    *http.Client
}

type ResendEmailRequest struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	Subject string   `json:"subject"`
	HTML    string   `json:"html"`
	Text    string   `json:"text,omitempty"`
}

type ResendResponse struct {
	ID    string `json:"id"`
	Error struct {
		Message string `json:"message"`
	} `json:"error,omitempty"`
}

func NewEmailService() *EmailService {
	apiKey := os.Getenv("RESEND_API_KEY")
	fromEmail := os.Getenv("RESEND_FROM_EMAIL")
	fromName := os.Getenv("RESEND_FROM_NAME")

	if fromEmail == "" {
		fromEmail = "noreply@ventavasos.cl"
	}
	if fromName == "" {
		fromName = "VentaVasos Ecommerce"
	}

	mockMode := apiKey == "" || apiKey == "re_your_resend_api_key"

	return &EmailService{
		apiKey:    apiKey,
		fromEmail: fromEmail,
		fromName:  fromName,
		mockMode:  mockMode,
		client:    &http.Client{Timeout: 10},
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

	emailReq := ResendEmailRequest{
		From:    from,
		To:      []string{to},
		Subject: subject,
		HTML:    body,
		Text:    body,
	}

	jsonData, err := json.Marshal(emailReq)
	if err != nil {
		return fmt.Errorf("failed to marshal email request: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, "POST", "https://api.resend.com/emails", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send email: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)

	if resp.StatusCode >= 400 {
		var resendResp ResendResponse
		if err := json.Unmarshal(bodyBytes, &resendResp); err == nil && resendResp.Error.Message != "" {
			return fmt.Errorf("resend error: %s", resendResp.Error.Message)
		}
		return fmt.Errorf("resend error: %d - %s", resp.StatusCode, string(bodyBytes))
	}

	var resendResp ResendResponse
	if err := json.Unmarshal(bodyBytes, &resendResp); err != nil {
		logger.Warn("Failed to parse Resend response:", err)
	}

	logger.WithFields(logrus.Fields{
		"to":          to,
		"subject":     subject,
		"status_code": resp.StatusCode,
		"email_id":    resendResp.ID,
		"provider":    "resend",
	}).Info("Email sent successfully via Resend")

	return nil
}
