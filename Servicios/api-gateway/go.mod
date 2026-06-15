module github.com/tu-org/VentaVasosEcommerce/Servicios/api-gateway

go 1.24.0

replace github.com/tu-org/VentaVasosEcommerce/Servicios/shared => ../shared

require (
	github.com/gorilla/mux v1.8.1
	github.com/jackc/pgx/v5 v5.5.2
	github.com/redis/go-redis/v9 v9.4.0
	github.com/rs/cors v1.10.1
	github.com/sirupsen/logrus v1.9.3
	github.com/tu-org/VentaVasosEcommerce/Servicios/shared v0.0.0
	golang.org/x/crypto v0.48.0
	golang.org/x/time v0.5.0
)

require (
	github.com/cespare/xxhash/v2 v2.2.0 // indirect
	github.com/dgryski/go-rendezvous v0.0.0-20200823014737-9f7001d12a5f // indirect
	github.com/golang-jwt/jwt/v5 v5.2.0 // indirect
	github.com/jackc/pgpassfile v1.0.0 // indirect
	github.com/jackc/pgservicefile v0.0.0-20231201235250-de7065d80cb9 // indirect
	github.com/jackc/puddle/v2 v2.2.1 // indirect
	github.com/stretchr/testify v1.11.1 // indirect
	golang.org/x/sync v0.19.0 // indirect
	golang.org/x/sys v0.41.0 // indirect
	golang.org/x/text v0.34.0 // indirect
)
