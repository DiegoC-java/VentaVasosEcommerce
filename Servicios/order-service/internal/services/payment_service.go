package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type PaymentService struct {
	accessToken   string
	publicKey     string
	webhookSecret string
	environment   string
	mockMode      bool
	client        *http.Client
}

type MercadoPagoPreference struct {
	Items []MPItem `json:"items"`
	Payer MPPayer  `json:"payer,omitempty"`
	BackURLs MPBackURLs `json:"back_urls"`
	AutoReturn string `json:"auto_return"`
	NotificationURL string `json:"notification_url,omitempty"`
	ExternalReference string `json:"external_reference"`
	StatementDescriptor string `json:"statement_descriptor,omitempty"`
}

type MPItem struct {
	Title       string  `json:"title"`
	Description string  `json:"description,omitempty"`
	Quantity    int     `json:"quantity"`
	UnitPrice   float64 `json:"unit_price"`
	CurrencyID  string  `json:"currency_id"`
}

type MPPayer struct {
	Email      string `json:"email,omitempty"`
	FirstName  string `json:"first_name,omitempty"`
	LastName   string `json:"last_name,omitempty"`
}

type MPBackURLs struct {
	Success string `json:"success"`
	Failure string `json:"failure"`
	Pending string `json:"pending"`
}

type MPPreferenceResponse struct {
	ID          string `json:"id"`
	InitPoint   string `json:"init_point"`
	SandboxInitPoint string `json:"sandbox_init_point"`
}

type MPPayment struct {
	ID                int64   `json:"id"`
	Status            string  `json:"status"`
	StatusDetail      string  `json:"status_detail"`
	TransactionAmount float64 `json:"transaction_amount"`
	ExternalReference string  `json:"external_reference"`
	PayerEmail        string  `json:"payer_email,omitempty"`
}

func NewPaymentService() *PaymentService {
	accessToken := os.Getenv("MERCADOPAGO_ACCESS_TOKEN")
	publicKey := os.Getenv("MERCADOPAGO_PUBLIC_KEY")
	webhookSecret := os.Getenv("MERCADOPAGO_WEBHOOK_SECRET")
	environment := os.Getenv("MERCADOPAGO_ENV")

	if environment == "" {
		environment = "sandbox"
	}

	mockMode := accessToken == "" || accessToken == "TEST-your-test-access-token"

	return &PaymentService{
		accessToken:   accessToken,
		publicKey:     publicKey,
		webhookSecret: webhookSecret,
		environment:   environment,
		mockMode:      mockMode,
		client:        &http.Client{Timeout: 15 * time.Second},
	}
}

func (s *PaymentService) CreatePreference(ctx context.Context, orderNumber string, items []MPItem, totalAmount float64, customerEmail string) (*MPPreferenceResponse, error) {
	if s.mockMode {
		logger.Info("[MOCK] MercadoPago preference would be created (configure MERCADOPAGO_ACCESS_TOKEN)")
		return &MPPreferenceResponse{
			ID:        "mock-preference-id",
			InitPoint: "https://www.mercadopago.com/mock/checkout",
			SandboxInitPoint: "https://sandbox.mercadopago.com/mock/checkout",
		}, nil
	}

	baseURL := os.Getenv("NEXT_PUBLIC_API_URL")
	if baseURL == "" {
		baseURL = "http://localhost:3000"
	}

	preference := MercadoPagoPreference{
		Items: items,
		Payer: MPPayer{
			Email: customerEmail,
		},
		BackURLs: MPBackURLs{
			Success: fmt.Sprintf("%s/checkout/success", baseURL),
			Failure: fmt.Sprintf("%s/checkout/failure", baseURL),
			Pending: fmt.Sprintf("%s/checkout/pending", baseURL),
		},
		AutoReturn: "approved",
		NotificationURL: fmt.Sprintf("%s/api/webhooks/mercadopago", baseURL),
		ExternalReference: orderNumber,
		StatementDescriptor: "VASOS ECOMMERCE",
	}

	jsonData, err := json.Marshal(preference)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal preference: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, "POST", "https://api.mercadopago.com/checkout/preferences", bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.accessToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to create preference: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("mercadopago error: %d - %s", resp.StatusCode, string(bodyBytes))
	}

	var mpResp MPPreferenceResponse
	if err := json.Unmarshal(bodyBytes, &mpResp); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	logger.WithFields(map[string]interface{}{
		"preference_id": mpResp.ID,
		"order_number":  orderNumber,
		"amount":        totalAmount,
	}).Info("MercadoPago preference created successfully")

	return &mpResp, nil
}

func (s *PaymentService) GetPaymentInfo(ctx context.Context, paymentID string) (*MPPayment, error) {
	if s.mockMode {
		logger.Info("[MOCK] MercadoPago payment info would be retrieved")
		return &MPPayment{
			ID:                123456,
			Status:            "approved",
			StatusDetail:      "accredited",
			TransactionAmount: 10000,
			ExternalReference: "mock-order",
		}, nil
	}

	url := fmt.Sprintf("https://api.mercadopago.com/v1/payments/%s", paymentID)
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.accessToken)

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to get payment: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("mercadopago error: %d - %s", resp.StatusCode, string(bodyBytes))
	}

	var payment MPPayment
	if err := json.Unmarshal(bodyBytes, &payment); err != nil {
		return nil, fmt.Errorf("failed to parse payment: %w", err)
	}

	return &payment, nil
}

func (s *PaymentService) GetPublicKey() string {
	if s.mockMode {
		return "TEST-mock-public-key"
	}
	return s.publicKey
}
