package services

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"

	"github.com/mercadopago/sdk-go/pkg/config"
	"github.com/mercadopago/sdk-go/pkg/payment"
	"github.com/mercadopago/sdk-go/pkg/preference"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type PaymentService struct {
	accessToken   string
	publicKey     string
	webhookSecret string
	environment   string
	mockMode      bool
	prefClient    preference.Client
	paymentClient payment.Client
}

type MPItem struct {
	Title       string  `json:"title"`
	Description string  `json:"description,omitempty"`
	Quantity    int     `json:"quantity"`
	UnitPrice   float64 `json:"unit_price"`
	CurrencyID  string  `json:"currency_id"`
}

type MPPreferenceResponse struct {
	ID               string `json:"id"`
	InitPoint        string `json:"init_point"`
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
	}
}

func (s *PaymentService) ensureClients() error {
	if s.mockMode {
		return nil
	}
	if s.prefClient != nil && s.paymentClient != nil {
		return nil
	}

	cfg, err := config.New(s.accessToken)
	if err != nil {
		return fmt.Errorf("failed to initialize mercadopago sdk config: %w", err)
	}

	s.prefClient = preference.NewClient(cfg)
	s.paymentClient = payment.NewClient(cfg)
	return nil
}

func (s *PaymentService) CreatePreference(ctx context.Context, orderNumber string, items []MPItem, totalAmount float64, customerEmail string) (*MPPreferenceResponse, error) {
	if s.mockMode {
		logger.Info("[MOCK] MercadoPago preference would be created (configure MERCADOPAGO_ACCESS_TOKEN)")
		return &MPPreferenceResponse{
			ID:               "mock-preference-id",
			InitPoint:        "https://www.mercadopago.com/mock/checkout",
			SandboxInitPoint: "https://sandbox.mercadopago.com/mock/checkout",
		}, nil
	}

	baseURL := os.Getenv("NEXT_PUBLIC_API_URL")
	if baseURL == "" {
		baseURL = "http://localhost:3000"
	}

	if err := s.ensureClients(); err != nil {
		return nil, err
	}

	mpItems := make([]preference.ItemRequest, 0, len(items))
	for _, item := range items {
		mpItems = append(mpItems, preference.ItemRequest{
			Title:       item.Title,
			Description: item.Description,
			Quantity:    item.Quantity,
			UnitPrice:   item.UnitPrice,
			CurrencyID:  item.CurrencyID,
		})
	}

	mpReq := preference.Request{
		Items: mpItems,
		BackURLs: &preference.BackURLsRequest{
			Success: fmt.Sprintf("%s/checkout/success", baseURL),
			Failure: fmt.Sprintf("%s/checkout/failure", baseURL),
			Pending: fmt.Sprintf("%s/checkout/pending", baseURL),
		},
		AutoReturn:          "approved",
		NotificationURL:     fmt.Sprintf("%s/api/webhooks/mercadopago", baseURL),
		ExternalReference:   orderNumber,
		StatementDescriptor: "VENTAVASOS",
	}
	if customerEmail != "" {
		mpReq.Payer = &preference.PayerRequest{Email: customerEmail}
	}

	resp, err := s.prefClient.Create(ctx, mpReq)
	if err != nil {
		return nil, fmt.Errorf("failed to create preference with mercadopago sdk: %w", err)
	}

	mpResp := &MPPreferenceResponse{
		ID:               resp.ID,
		InitPoint:        resp.InitPoint,
		SandboxInitPoint: resp.SandboxInitPoint,
	}

	logger.WithFields(map[string]interface{}{
		"preference_id": mpResp.ID,
		"order_number":  orderNumber,
		"amount":        totalAmount,
	}).Info("MercadoPago preference created successfully")

	return mpResp, nil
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

	if err := s.ensureClients(); err != nil {
		return nil, err
	}

	id, err := strconv.Atoi(paymentID)
	if err != nil {
		return nil, fmt.Errorf("invalid payment id %q: %w", paymentID, err)
	}

	resp, err := s.paymentClient.Get(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("failed to get payment with mercadopago sdk: %w", err)
	}

	result := &MPPayment{
		ID:                int64(resp.ID),
		Status:            resp.Status,
		StatusDetail:      resp.StatusDetail,
		TransactionAmount: resp.TransactionAmount,
		ExternalReference: resp.ExternalReference,
	}
	if resp.Payer.Email != "" {
		result.PayerEmail = resp.Payer.Email
	}

	return result, nil
}

func (s *PaymentService) GetPublicKey() string {
	if s.mockMode {
		return "TEST-mock-public-key"
	}
	return s.publicKey
}

func (s *PaymentService) ParseWebhookPaymentID(payload []byte, query map[string][]string) (string, error) {
	if id := firstQuery(query, "data.id"); id != "" {
		return id, nil
	}
	if id := firstQuery(query, "id"); id != "" {
		return id, nil
	}

	var notification map[string]any
	if err := json.Unmarshal(payload, &notification); err != nil {
		return "", fmt.Errorf("invalid webhook payload: %w", err)
	}

	if dataMap, ok := notification["data"].(map[string]any); ok {
		switch v := dataMap["id"].(type) {
		case string:
			if v != "" {
				return v, nil
			}
		case float64:
			if v > 0 {
				return strconv.FormatInt(int64(v), 10), nil
			}
		}
	}

	if idVal, ok := notification["id"]; ok {
		switch v := idVal.(type) {
		case string:
			if v != "" {
				return v, nil
			}
		case float64:
			if v > 0 {
				return strconv.FormatInt(int64(v), 10), nil
			}
		}
	}

	return "", fmt.Errorf("payment id not found in webhook")
}

func (s *PaymentService) ValidateWebhookSignature(headers map[string]string, query map[string][]string) bool {
	if s.mockMode || s.webhookSecret == "" {
		return true
	}

	xSignature := headers["x-signature"]
	xRequestID := headers["x-request-id"]
	if xSignature == "" || xRequestID == "" {
		return false
	}

	parts := parseSignatureParts(xSignature)
	ts := parts["ts"]
	v1 := strings.ToLower(parts["v1"])
	if ts == "" || v1 == "" {
		return false
	}

	dataID := firstQuery(query, "data.id")
	if dataID == "" {
		dataID = firstQuery(query, "id")
	}

	template := fmt.Sprintf("id:%s;request-id:%s;ts:%s;", dataID, xRequestID, ts)
	h := hmac.New(sha256.New, []byte(s.webhookSecret))
	_, _ = h.Write([]byte(template))
	expected := fmt.Sprintf("%x", h.Sum(nil))

	return hmac.Equal([]byte(expected), []byte(v1))
}

func firstQuery(values map[string][]string, key string) string {
	v := values[key]
	if len(v) == 0 {
		return ""
	}
	return v[0]
}

func parseSignatureParts(signature string) map[string]string {
	result := make(map[string]string)
	segments := strings.Split(signature, ",")
	for _, seg := range segments {
		kv := strings.SplitN(strings.TrimSpace(seg), "=", 2)
		if len(kv) != 2 {
			continue
		}
		result[strings.ToLower(strings.TrimSpace(kv[0]))] = strings.TrimSpace(kv[1])
	}
	return result
}
