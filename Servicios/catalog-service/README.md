# Catalog Service

Microservicio para gestión del catálogo de productos, stock y precios dinámicos.

## 🎯 Responsabilidades

- Lectura/escritura de catálogo de vasos
- Gestión de inventario y stock
- Filtros y búsqueda de productos
- Precios dinámicos por región/demanda
- Caché agresivo para alto rendimiento

## 📡 API Endpoints

### Products

```
GET    /api/v1/products              # Listar productos (paginado + filtros)
GET    /api/v1/products/{id}         # Obtener detalles de producto
POST   /api/v1/products              # Crear producto (admin)
PUT    /api/v1/products/{id}         # Actualizar producto (admin)
PATCH  /api/v1/products/{id}/stock   # Actualizar stock
GET    /api/v1/products/{id}/price   # Obtener precio con dynamic pricing
```

### Health

```
GET    /health                       # Health check básico
GET    /ready                        # Readiness check (DB + Redis)
```

## 🚀 Inicio Rápido

### Con Docker

```bash
# Build
docker build -t vasos/catalog-service:latest -f Dockerfile ../../

# Run
docker run -p 8081:8081 --env-file ../../.env vasos/catalog-service:latest
```

### Desarrollo Local

```bash
# Instalar dependencias
go mod download

# Copiar env
cp ../../.env.example ../../.env

# Ejecutar
go run cmd/server/main.go

# Con hot reload (air)
air
```

## 🧪 Testing

```bash
# Unit tests
go test ./... -v

# Coverage
go test ./... -coverprofile=coverage.out
go tool cover -html=coverage.out
```

## 📊 Dynamic Pricing

El servicio consulta la tabla `catalog.dynamic_prices` para ajustar precios según:
- **Región**: SANTIAGO, VALPARAISO, BIO BIO, etc
- **Stock**: Menor stock → mayor precio
- **Demanda**: Mayor demanda → mayor precio
- **Tiempo**: Precios especiales por horario

Ejemplo:
```
GET /api/v1/products/1/price?region=SANTIAGO

Response:
{
  "success": true,
  "data": {
    "product_id": 1,
    "region": "SANTIAGO",
    "price": 3590,
    "demand_multiplier": 1.2,
    "currency": "CLP"
  }
}
```

## 🔧 Variables de Entorno

```env
PORT=8081
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres_dev_2026
DB_NAME=vasos_ecommerce
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026
LOG_LEVEL=info
```

## 📦 Dependencias

- `gorilla/mux` - HTTP router
- `pgx/v5` - PostgreSQL driver
- `go-redis/v9` - Redis client
- `logrus` - Logging
- `shared` - Librerías compartidas

---

**Puerto:** 8081  
**Última actualización:** 17 de febrero de 2026
