# 🏗️ Arquitectura de Microservicios - VentaVasos

Backend basado en **microservicios en Go** para e-commerce con tracking GPS en tiempo real.

## 📊 Arquitectura

```
┌─────────────┐
│   Cliente   │
│ (Next.js)   │
└──────┬──────┘
       │ HTTP/WebSocket
       ▼
┌─────────────────────────────────────────┐
│        API Gateway (8080)               │
│  ┌─────────────────────────────────┐   │
│  │ • Rate Limiting (100 req/min)   │   │
│  │ • JWT Authentication            │   │
│  │ • CORS                          │   │
│  │ • Routing & Proxy               │   │
│  └─────────────────────────────────┘   │
└────┬────────┬────────┬────────┬────────┘
     │        │        │        │
     ▼        ▼        ▼        ▼
┌──────────────────────────────────────────┐
│      Microservicios (Internos)          │
├──────────┬──────────┬──────────┬────────┤
│ Catalog  │  Order   │ Tracking │ Notify │
│  (8081)  │  (8082)  │  (8083)  │ (8084) │
├──────────┴──────────┴──────────┴────────┤
│ • Stateless (horizontal scaling)        │
│ • Shared libraries (DRY)                │
│ • Health checks (/health, /ready)       │
└──────────┬────────────┬──────────────────┘
           │            │
           ▼            ▼
     ┌──────────┐  ┌─────────┐
     │PostgreSQL│  │  Redis  │
     │  (5432)  │  │ (6379)  │
     └──────────┘  └─────────┘
```

## 🎯 Microservicios

### 1. API Gateway (Puerto 8080) 🚪

**Responsabilidad:** Punto de entrada único para todos los clientes

- **Rate Limiting:** 100 requests/minuto por IP (Redis-based)
- **Authentication:** JWT validation + role-based access control
- **Proxy:** Reverse proxy a microservicios internos
- **CORS:** Configuración para frontend

**Tecnologías:**
- `gorilla/mux` - routing
- `rs/cors` - CORS middleware
- `go-redis` - rate limiting

📖 [Ver README completo](./api-gateway/README.md)

---

### 2. Catalog Service (Puerto 8081) 📦

**Responsabilidad:** Gestión de catálogo de productos

- Lectura/escritura de productos (vasos)
- Gestión de inventario y stock
- Filtros y búsqueda (material, precio, disponibilidad)
- **Dynamic Pricing** por región y demanda
- Caché agresivo (Redis, 1 hora TTL)

**Endpoints clave:**
```
GET    /api/v1/products              # Listar con filtros
GET    /api/v1/products/{id}         # Detalle
POST   /api/v1/products              # Crear (admin)
PATCH  /api/v1/products/{id}/stock   # Actualizar stock
GET    /api/v1/products/{id}/price   # Precio dinámico
```

**Tecnologías:**
- `pgx/v5` - PostgreSQL driver
- `go-redis` - caching
- Repository pattern con cache-aside strategy

📖 [Ver README completo](./catalog-service/README.md)

---

### 3. Order Service (Puerto 8082) 🛒

**Responsabilidad:** Gestión de órdenes y pagos

- Carrito de compras (Redis-based, 24h TTL)
- Creación de órdenes con bloqueo atómico de inventario
- Integración con **Webpay Plus** (pagos en Chile)
- Webhooks para confirmación de pago
- Histórico de órdenes por usuario

**Endpoints clave:**
```
GET    /api/v1/cart                  # Obtener carrito
POST   /api/v1/cart/items            # Agregar producto
POST   /api/v1/orders                # Crear orden desde carrito
POST   /api/v1/orders/{id}/payment   # Iniciar pago
POST   /api/v1/webhooks/webpay       # Webhook Webpay
```

**Flujo de compra:**
1. Cliente agrega productos al carrito (Redis)
2. Cliente crea orden → `order_number` generado
3. Inventario se decrementa atómicamente (PostgreSQL transaction)
4. Carrito se limpia automáticamente
5. Cliente redirige a Webpay para pagar
6. Webpay envía webhook → actualiza `payment_status`
7. Si aprobado → crea `shipment` automáticamente

**Tecnologías:**
- `pgx/v5` - transacciones ACID
- `go-redis` - carrito temporal
- `google/uuid` - order numbers únicos

📖 [Ver README completo](./order-service/README.md)

---

### 4. Tracking Service (Puerto 8083) 📍

**Responsabilidad:** GPS tracking en tiempo real

- **GPS updates cada 30 segundos** desde driver app
- **WebSocket server** para streaming a clientes
- **Redis Pub/Sub** para broadcasting
- Cálculo de **ETA** (Haversine formula)
- PostGIS para queries geoespaciales
- Historial de ubicaciones

**Endpoints clave:**
```
GET    /api/v1/shipments/{id}                 # Detalles de envío
POST   /api/v1/shipments/{id}/location        # Update GPS (driver)
GET    /api/v1/shipments/{id}/eta             # Calcular ETA
GET    /api/v1/shipments/{id}/updates         # Historial
WS     /ws/track/{shipment_id}                # WebSocket real-time
```

**Flujo de tracking:**
1. Driver app envía POST con GPS cada 30s
2. Service guarda en PostgreSQL + caché Redis (5min TTL)
3. Service publica a Redis Pub/Sub (`tracking:1`)
4. WebSocket Hub recibe del Pub/Sub
5. Hub broadcastea a todos los clientes conectados
6. Cliente web/mobile recibe update en tiempo real

**Tecnologías:**
- `gorilla/websocket` - conexiones bidireccionales
- `go-redis` - pub/sub messaging
- PostGIS - geometría geoespacial
- `paulmach/orb` - cálculos de distancia

📖 [Ver README completo](./tracking-service/README.md)

---

### 5. Notification Service (Puerto 8084) 📧

**Responsabilidad:** Envío de notificaciones

- **Emails** via SendGrid / AWS SES
- **SMS** via Twilio
- **Push notifications** via Firebase Cloud Messaging (FCM)
- Queue-based con Redis (alta disponibilidad)
- Retry logic automático
- Templates para notificaciones comunes

**Endpoints clave:**
```
POST   /api/v1/notifications/email    # Enviar email
POST   /api/v1/notifications/sms      # Enviar SMS
POST   /api/v1/notifications/push     # Enviar push
```

**Notificaciones automáticas:**
- Orden confirmada
- Pago aprobado
- Envío despachado
- ETA actualizado (driver cerca)
- Entrega completada

**Tecnologías:**
- `sendgrid/sendgrid-go` - emails
- `twilio/twilio-go` - SMS
- Redis queues con `BRPOP` (blocking pop)

📖 [Ver README completo](./notification-service/README.md)

---

## 🔗 Shared Libraries

Librería compartida entre todos los microservicios (DRY principle):

```
shared/
├── database/    # PostgreSQL connection pooling
├── redis/       # Redis client + pub/sub
├── jwt/         # JWT generation & validation
├── logger/      # Structured logging (logrus)
├── models/      # Domain models (User, Product, Order, etc.)
└── response/    # Standardized API responses
```

Cada microservicio importa: `github.com/tu-org/VentaVasosEcommerce/Servicios/shared`

---

## 🚀 Inicio Rápido

### Requisitos

- Docker 24+ y Docker Compose 2.20+
- 8GB RAM disponible (total 5 microservicios)
- Go 1.21+ (para desarrollo local)

### Levantar todo

```bash
# Desde la raíz del proyecto
docker-compose up -d

# O con herramientas de desarrollo (PgAdmin, Redis Commander)
docker-compose --profile tools up -d

# Ver logs
docker-compose logs -f

# Ver estado
docker-compose ps
```

### Verificar salud

```bash
# API Gateway
curl http://localhost:8080/health
curl http://localhost:8080/ready

# Catalog Service
curl http://localhost:8081/health

# Order Service
curl http://localhost:8082/health

# Tracking Service
curl http://localhost:8083/health

# Notification Service
curl http://localhost:8084/health
```

### Prueba de integración

```bash
# 1. Obtener productos (público)
curl http://localhost:8080/api/v1/products

# 2. Authenticarse (obtener JWT)
# (requiere frontend o llamar directamente a /api/login)

# 3. Agregar al carrito (con JWT)
curl -X POST http://localhost:8080/api/v1/cart/items \
  -H "Authorization: Bearer <jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{"product_id": 1, "quantity": 2, "price": 1990}'

# 4. Crear orden
curl -X POST http://localhost:8080/api/v1/orders \
  -H "Authorization: Bearer <jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "delivery_address": "Av. Libertador Bernardo O'Higgins 1234, Santiago",
    "latitude": -33.4489,
    "longitude": -70.6693
  }'

# 5. Tracking en tiempo real (WebSocket)
# Usar cliente WebSocket o navegador:
ws://localhost:8083/ws/track/1
```

---

## 🏃 Desarrollo Local (sin Docker)

### 1. Iniciar bases de datos

```bash
cd BD
docker-compose up -d
```

### 2. Instalar dependencias compartidas

```bash
cd Servicios/shared
go mod download
```

### 3. Ejecutar microservicio

```bash
# Catalog Service
cd Servicios/catalog-service
go run cmd/server/main.go

# Order Service
cd Servicios/order-service
go run cmd/server/main.go

# Etc...
```

### 4. Hot reload con Air (opcional)

```bash
# Instalar Air
go install github.com/cosmtrek/air@latest

# En cada microservicio
cd catalog-service
air

# Auto-recompila al detectar cambios
```

---

## 📊 Monitoreo y Observabilidad

### Health Checks

Todos los servicios exponen:
- `/health` - Health check básico (siempre 200 OK si el proceso vive)
- `/ready` - Readiness check (verifica DB, Redis, etc.)

Usado por Docker HEALTHCHECK y Kubernetes probes.

### Logs Estructurados

Todos los servicios usan `logrus` con formato JSON:

```json
{
  "level": "info",
  "msg": "Product created successfully",
  "product_id": 15,
  "sku": "VASO-POLICARBONATO-500ML",
  "time": "2026-02-17T14:25:00Z",
  "service": "catalog-service"
}
```

### Métricas (Futuro)

- Prometheus exporters en `/metrics`
- Grafana dashboards
- Tracing con OpenTelemetry

---

## 🔒 Seguridad

### JWT Authentication

- Tokens firmados con HS256 (cambiar a RS256 en producción)
- Claims: `user_id`, `email`, `role`, `exp`
- Expiration: 1 hora (configurable)

### Rate Limiting

- 100 requests/minuto por IP (API Gateway)
- Almacenado en Redis con TTL automático
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`

### CORS

- Origins permitidos: `localhost:3000`, `ventavasos.cl`
- Credentials: enabled

### Secrets Management

- Variables de entorno via `.env`
- Para producción: **AWS Secrets Manager** o **HashiCorp Vault**
- NUNCA commitear `.env` a Git

---

## 📈 Escalabilidad

### Horizontal Scaling

Todos los servicios son **stateless** (sin estado local):

```bash
# Escalar catalog-service a 3 réplicas
docker-compose up -d --scale catalog-service=3

# API Gateway hace load balancing automático
```

### Caching Strategy

- **Redis Cache-aside pattern:**
  1. Check cache first
  2. If miss → fetch from DB
  3. Store in cache with TTL
  4. Return data

- **TTLs:**
  - Productos: 1 hora
  - Precios dinámicos: 5 minutos
  - Ubicaciones GPS: 5 minutos
  - Carrito: 24 horas

### Database Optimization

- Connection pooling (10 conexiones por servicio)
- Indexes en columnas frecuentes (`sku`, `user_id`, `order_number`)
- PostGIS para queries geoespaciales eficientes
- Partitioning futuro si `shipment_updates` crece mucho

---

## 🧪 Testing

### Unit Tests

```bash
cd catalog-service
go test ./... -v

# Con coverage
go test ./... -coverprofile=coverage.out
go tool cover -html=coverage.out
```

### Integration Tests

```bash
# Desde raíz del proyecto
cd Test
pnpm test
```

### Load Testing

```bash
# Apache Bench
ab -n 10000 -c 100 http://localhost:8080/api/v1/products

# K6
k6 run load-test.js
```

---

## 📦 Dependencias Principales

| Librería | Versión | Uso |
|----------|---------|-----|
| `gorilla/mux` | 1.8.1 | HTTP routing |
| `pgx/v5` | 5.5.1 | PostgreSQL driver |
| `go-redis/v9` | 9.4.0 | Redis client |
| `gorilla/websocket` | 1.5.1 | WebSocket server |
| `sendgrid-go` | 3.14.0 | Email sending |
| `twilio-go` | 1.19.0 | SMS sending |
| `rs/cors` | 1.10.1 | CORS middleware |
| `logrus` | 1.9.3 | Structured logging |

---

## 🛠️ Herramientas de Desarrollo

### PgAdmin (puerto 5050)

Interfaz web para PostgreSQL:

```bash
docker-compose --profile tools up -d pgadmin

# Abrir: http://localhost:5050
# Email: admin@vasos.cl
# Password: admin123
```

### Redis Commander (puerto 8085)

Interfaz web para Redis:

```bash
docker-compose --profile tools up -d redis-commander

# Abrir: http://localhost:8085
```

---

## 📚 Referencias

- [Documentación técnica completa](../DOC.md)
- [Database schema](../BD/postgres/init/01-init-database.sql)
- [Frontend (Next.js)](../Front/README.md)

---

## 👥 Equipo

- **Backend Architecture:** Go 1.21 + Microservices pattern
- **Database:** PostgreSQL 16 + PostGIS
- **Cache:** Redis 7 (AOF + RDB)
- **Real-time:** WebSocket + Redis Pub/Sub
- **Payments:** Webpay Plus (Transbank Chile)
- **Notifications:** SendGrid (email) + Twilio (SMS)

---

**Última actualización:** 17 de febrero de 2026  
**Versión:** 1.0.0
