module github.com/tu-org/VentaVasosEcommerce/Servicios/notification-service

go 1.21

replace github.com/tu-org/VentaVasosEcommerce/Servicios/shared => ../shared

require (
	github.com/gorilla/mux v1.8.1
	github.com/redis/go-redis/v9 v9.4.0
	github.com/sendgrid/sendgrid-go v3.14.0+incompatible
	github.com/tu-org/VentaVasosEcommerce/Servicios/shared v0.0.0
	github.com/twilio/twilio-go v1.19.0
)

require (
	github.com/cespare/xxhash/v2 v2.2.0 // indirect
	github.com/dgryski/go-rendezvous v0.0.0-20200823014737-9f7001d12a5f // indirect
	github.com/golang/mock v1.6.0 // indirect
	github.com/pkg/errors v0.9.1 // indirect
	github.com/sendgrid/rest v2.6.9+incompatible // indirect
	github.com/sirupsen/logrus v1.9.3 // indirect
	golang.org/x/sys v0.16.0 // indirect
)
