# API Gateway 🚪

Punto de entrada principal para todos los microservicios.

## 🎯 Responsabilidades

- **Reverse Proxy** a microservicios
- **JWT Authentication** middleware
- **Rate Limiting** (100 req/min per IP)
- **CORS** configuration
- **Request Logging** centralizado
- **Role-based authorization** (USER, DRIVER, ADMIN)

## 📡 Arquitectura

```
Cliente → API Gateway (8080) → Microservicios
                 ↓
          [Catalog: 8081]
          [Order: 8082]
          [Tracking: 8083]
          [Notification: 8084]
```

## 🔐 Authentication

Todas las rutas protegidas requieren JWT en header:

```
Authorization: Bearer <jwt_token>
```

El Gateway extrae el token, lo valida y agrega headers para downstream services:
- `X-User-ID`
- `X-User-Email`
- `X-User-Role`

## 🚦 Rate Limiting

- **100 requests/minute** por IP
- Almacenado en Redis con TTL de 1 minuto
- Headers de respuesta:
  - `X-RateLimit-Limit: 100`
  - `X-RateLimit-Remaining: 87`
  - `X-RateLimit-Reset: 1708200000`

## 📋 Routes

### Public (no auth)

```
GET    /health                       # Health check
GET    /ready                        # Readiness check
GET    /api/v1/products              # Listar productos → catalog-service
GET    /api/v1/products/{id}         # Detalle producto → catalog-service
```

### Protected (JWT required)

```
# Cart & Orders → order-service
GET    /api/v1/cart
POST   /api/v1/cart/items
DELETE /api/v1/cart/items/{id}
POST   /api/v1/orders
GET    /api/v1/orders/{id}
POST   /api/v1/orders/{id}/payment

# Tracking → tracking-service
GET    /api/v1/shipments/{id}
GET    /api/v1/shipments/{id}/eta
GET    /api/v1/shipments/{id}/updates
```

### Driver Only (role: DRIVER)

```
POST   /api/v1/shipments/{id}/location    # Update GPS
GET    /api/v1/driver/{driver_id}/current # Current delivery
```

### Admin Only (role: ADMIN)

```
POST   /api/v1/products                   # Create product
PUT    /api/v1/products/{id}              # Update product
DELETE /api/v1/products/{id}              # Delete product
PATCH  /api/v1/products/{id}/stock        # Update stock
```

## 🔧 Variables de Entorno

```env
PORT=8080
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026

# Service URLs
CATALOG_SERVICE_URL=http://catalog-service:8081
ORDER_SERVICE_URL=http://order-service:8082
TRACKING_SERVICE_URL=http://tracking-service:8083
NOTIFICATION_SERVICE_URL=http://notification-service:8084

# JWT
JWT_SECRET=your_jwt_secret_key_256_bits

LOG_LEVEL=info
```

## 🚀 Inicio Rápido

```bash
# Build
docker build -t vasos/api-gateway:latest -f Dockerfile ../../

# Run (standalone)
docker run -p 8080:8080 --env-file ../../.env vasos/api-gateway:latest

# Run (with services)
docker-compose up -d
```

## 📊 Request Flow

1. **Client** envía request a `http://localhost:8080/api/v1/products`
2. **Rate Limiter** verifica límite de requests por IP
3. **Logging Middleware** registra request
4. **Auth Middleware** valida JWT (si requerido)
5. **Role Middleware** verifica permisos (si requerido)
6. **Proxy** forwarda a `catalog-service:8081/api/v1/products`
7. **Response** se devuelve al cliente

## 🎨 CORS Configuration

Permite requests desde:
- `http://localhost:3000` (desarrollo)
- `https://ventavasos.cl` (producción)

Métodos permitidos: GET, POST, PUT, PATCH, DELETE, OPTIONS

## 📦 Dependencias

- `gorilla/mux` - HTTP router
- `rs/cors` - CORS middleware
- `go-redis/v9` - Rate limiting
- `golang.org/x/time/rate` - Token bucket algorithm
- `shared/jwt` - JWT validation

---

**Puerto:** 8080  
**Última actualización:** 17 de febrero de 2026
