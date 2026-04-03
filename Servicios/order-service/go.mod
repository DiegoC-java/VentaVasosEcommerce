module github.com/tu-org/VentaVasosEcommerce/Servicios/order-service

go 1.21

replace github.com/tu-org/VentaVasosEcommerce/Servicios/shared => ../shared

require (
	github.com/gorilla/mux v1.8.1
	github.com/jackc/pgx/v5 v5.5.2
	github.com/jung-kurt/gofpdf v1.16.2
	github.com/mercadopago/sdk-go v1.8.0
	github.com/redis/go-redis/v9 v9.4.0
	github.com/sirupsen/logrus v1.9.3
	github.com/tu-org/VentaVasosEcommerce/Servicios/shared v0.0.0
)

require (
	github.com/cespare/xxhash/v2 v2.2.0 // indirect
	github.com/dgryski/go-rendezvous v0.0.0-20200823014737-9f7001d12a5f // indirect
	github.com/google/uuid v1.5.0 // indirect
	github.com/jackc/pgpassfile v1.0.0 // indirect
	github.com/jackc/pgservicefile v0.0.0-20231201235250-de7065d80cb9 // indirect
	github.com/jackc/puddle/v2 v2.2.1 // indirect
	golang.org/x/crypto v0.18.0 // indirect
	golang.org/x/sync v0.6.0 // indirect
	golang.org/x/sys v0.16.0 // indirect
	golang.org/x/text v0.14.0 // indirect
)
