module github.com/tu-org/VentaVasosEcommerce/Servicios/notification-service

go 1.24.0

replace github.com/tu-org/VentaVasosEcommerce/Servicios/shared => ../shared

require (
	github.com/gorilla/mux v1.8.1
	github.com/redis/go-redis/v9 v9.4.0
	github.com/resend/resend-go/v3 v3.3.0
	github.com/sirupsen/logrus v1.9.3
	github.com/tu-org/VentaVasosEcommerce/Servicios/shared v0.0.0
)

require (
	github.com/cespare/xxhash/v2 v2.2.0 // indirect
	github.com/dgryski/go-rendezvous v0.0.0-20200823014737-9f7001d12a5f // indirect
	github.com/stretchr/testify v1.11.1 // indirect
	golang.org/x/sys v0.41.0 // indirect
)
