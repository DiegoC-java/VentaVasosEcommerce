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

type SMSService struct {
	provider   string
	apiKey     string
	apiSecret  string
	fromPhone  string
	mockMode   bool
	client     *http.Client
}

type VonageRequest struct {
	From string `json:"from"`
	To   string `json:"to"`
	Text string `json:"text"`
}

type VonageResponse struct {
	Messages []struct {
		Status       string `json:"status"`
		MessageID    string `json:"message-id"`
		ErrorText    string `json:"error-text,omitempty"`
	} `json:"messages"`
}

func NewSMSService() *SMSService {
	provider := os.Getenv("SMS_PROVIDER")
	if provider == "" {
		provider = "vonage"
	}

	vonageKey := os.Getenv("VONAGE_API_KEY")
	vonageSecret := os.Getenv("VONAGE_API_SECRET")
	vonageFrom := os.Getenv("VONAGE_PHONE_NUMBER")
	
	twilioSid := os.Getenv("TWILIO_ACCOUNT_SID")
	twilioToken := os.Getenv("TWILIO_AUTH_TOKEN")
	twilioFrom := os.Getenv("TWILIO_PHONE_NUMBER")

	var apiKey, apiSecret, fromPhone string
	var mockMode bool

	if provider == "vonage" {
		apiKey = vonageKey
		apiSecret = vonageSecret
		fromPhone = vonageFrom
		mockMode = apiKey == "" || apiKey == "your-vonage-api-key"
	} else {
		provider = "twilio"
		apiKey = twilioSid
		apiSecret = twilioToken
		fromPhone = twilioFrom
		mockMode = apiKey == "" || apiKey == "your-twilio-account-sid"
	}

	return &SMSService{
		provider:  provider,
		apiKey:    apiKey,
		apiSecret: apiSecret,
		fromPhone: fromPhone,
		mockMode:  mockMode,
		client:    &http.Client{Timeout: 10},
	}
}

func (s *SMSService) Send(ctx context.Context, to, body string) error {
	if s.mockMode {
		logger.WithFields(logrus.Fields{
			"to":       to,
			"body":     body,
			"provider": s.provider,
		}).Info(fmt.Sprintf("[MOCK] SMS would be sent (configure %s credentials to send real SMS)", s.provider))
		return nil
	}

	if s.provider == "vonage" {
		return s.sendVonage(ctx, to, body)
	}
	return s.sendTwilio(ctx, to, body)
}

func (s *SMSService) sendVonage(ctx context.Context, to, body string) error {
	smsReq := VonageRequest{
		From: s.fromPhone,
		To:   to,
		Text: body,
	}

	jsonData, err := json.Marshal(smsReq)
	if err != nil {
		return fmt.Errorf("failed to marshal SMS request: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, "POST", "https://rest.nexmo.com/sms/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.SetBasicAuth(s.apiKey, s.apiSecret)

	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send SMS: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)

	var vonageResp VonageResponse
	if err := json.Unmarshal(bodyBytes, &vonageResp); err != nil {
		return fmt.Errorf("failed to parse Vonage response: %w", err)
	}

	if len(vonageResp.Messages) == 0 {
		return fmt.Errorf("no messages in Vonage response")
	}

	msg := vonageResp.Messages[0]
	if msg.Status != "0" {
		return fmt.Errorf("vonage error: %s", msg.ErrorText)
	}

	logger.WithFields(logrus.Fields{
		"to":         to,
		"message_id": msg.MessageID,
		"provider":   "vonage",
	}).Info("SMS sent successfully via Vonage (FREE)")

	return nil
}

func (s *SMSService) sendTwilio(ctx context.Context, to, body string) error {
	payload := map[string]string{
		"To":   to,
		"From": s.fromPhone,
		"Body": body,
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal SMS request: %w", err)
	}

	url := fmt.Sprintf("https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json", s.apiKey)
	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.SetBasicAuth(s.apiKey, s.apiSecret)

	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send SMS: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		bodyBytes, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("twilio error: %d - %s", resp.StatusCode, string(bodyBytes))
	}

	logger.WithFields(logrus.Fields{
		"to":       to,
		"provider": "twilio",
	}).Info("SMS sent successfully via Twilio")

	return nil
}
