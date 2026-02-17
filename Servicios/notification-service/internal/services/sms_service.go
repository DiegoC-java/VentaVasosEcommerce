package services

import (
	"context"
	"os"

	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/twilio/twilio-go"
	openapi "github.com/twilio/twilio-go/rest/api/v2010"
)

type SMSService struct {
	accountSid string
	authToken  string
	fromPhone  string
	mockMode   bool
}

func NewSMSService() *SMSService {
	accountSid := os.Getenv("TWILIO_ACCOUNT_SID")
	authToken := os.Getenv("TWILIO_AUTH_TOKEN")
	fromPhone := os.Getenv("TWILIO_FROM_PHONE")

	// Mock mode if no credentials
	mockMode := accountSid == "" || authToken == ""

	return &SMSService{
		accountSid: accountSid,
		authToken:  authToken,
		fromPhone:  fromPhone,
		mockMode:   mockMode,
	}
}

func (s *SMSService) Send(ctx context.Context, to, body string) error {
	if s.mockMode {
		logger.WithFields(logrus.Fields{
			"to":   to,
			"body": body,
		}).Info("[MOCK] SMS would be sent")
		return nil
	}

	client := twilio.NewRestClientWithParams(twilio.ClientParams{
		Username: s.accountSid,
		Password: s.authToken,
	})

	params := &openapi.CreateMessageParams{}
	params.SetTo(to)
	params.SetFrom(s.fromPhone)
	params.SetBody(body)

	resp, err := client.Api.CreateMessage(params)
	if err != nil {
		return err
	}

	logger.WithFields(logrus.Fields{
		"to":  to,
		"sid": *resp.Sid,
	}).Info("SMS sent via Twilio")

	return nil
}
