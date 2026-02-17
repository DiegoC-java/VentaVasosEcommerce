# 🔗 Integración Completa: BD → Servicios → Frontend

Documentación de la integración completa del stack VentaVasos.

## 📊 Arquitectura Integrada

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│  🎨 FRONTEND (Next.js - Puerto 3000)                │
│                                                     │
│  ┌──────────────────────────────────────────┐      │
│  │  Components (React)                      │      │
│  │    ↓                                     │      │
│  │  Services (catalogService, orderService) │      │
│  │    ↓                                     │      │
│  │  API Client (fetch + JWT)                │      │
│  └──────────────┬───────────────────────────┘      │
│                 │ HTTP/WebSocket                   │
└─────────────────┼───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│  🚪 API GATEWAY (Puerto 8080)                       │
│  ┌──────────────────────────────────────────┐      │
│  │  • Rate Limiting (Redis)                 │      │
│  │  • JWT Validation                        │      │
│  │  • CORS                                  │      │
│  │  • Reverse Proxy                         │      │
│  └──────────────┬───────────────────────────┘      │
└─────────────────┼───────────────────────────────────┘
                  │
        ┌─────────┼─────────┬─────────┐
        ▼         ▼         ▼         ▼
    ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
    │ 8081 │ │ 8082 │ │ 8083 │ │ 8084 │
    └──┬───┘ └──┬───┘ └──┬───┘ └──────┘
       │        │        │
       ▼        ▼        ▼
┌─────────────────────────────────┐
│  📊 BASES DE DATOS              │
│                                 │
│  ┌─────────────┐ ┌───────────┐ │
│  │ PostgreSQL  │ │   Redis   │ │
│  │   (5432)    │ │  (6379)   │ │
│  └─────────────┘ └───────────┘ │
└─────────────────────────────────┘
```

## 🔌 Puntos de Integración

### 1. Frontend → API Gateway

**Frontend usa estos servicios:**

```typescript
// /Front/src/services/catalogService.ts
import { apiClient } from '@/lib/api-client';

// Obtener productos
const products = await getProducts({ material: 'PLASTICO', page: 1 });

// Obtener precio dinámico
const price = await getProductPrice(productId, 'SANTIAGO');
```

**API Client maneja:**
- JWT automático desde cookies
- Retry logic
- Error handling centralizado
- Headers de autenticación

### 2. API Gateway → Microservicios

**Routing configurado en** [api-gateway/cmd/server/main.go](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Servicios/api-gateway/cmd/server/main.go):

```go
// Productos (público)
api.HandleFunc("/products", serviceProxy.ProxyToCatalog).Methods("GET")

// Carrito (protegido con JWT)
protected.HandleFunc("/cart", serviceProxy.ProxyToOrder).Methods("GET")

// Tracking (protegido)
protected.HandleFunc("/shipments/{id}", serviceProxy.ProxyToTracking).Methods("GET")
```

### 3. Microservicios → Bases de Datos

**PostgreSQL:**
- Catalog Service → `catalog.products`, `catalog.dynamic_prices`
- Order Service → `orders.orders`, `orders.order_items`
- Tracking Service → `logistics.shipments`, `logistics.shipment_updates`

**Redis:**
- Catalog Service → Caché de productos (1h TTL)
- Order Service → Carrito temporal (24h TTL)
- Tracking Service → Ubicaciones GPS (5min TTL) + Pub/Sub
- API Gateway → Rate limiting (1min TTL)

## 🚀 Scripts de Inicio

### Start All (Orden correcto)

```bash
./start-all.sh
```

**Secuencia:**
1. ✅ PostgreSQL + Redis (esperan health check)
2. ✅ Microservicios backend (catalog, order, tracking, notification)
3. ✅ API Gateway (espera a microservicios)
4. ✅ Frontend (espera a API Gateway)

### Verificar Integración

```bash
./verify-integration.sh
```

**Verifica:**
- ✅ Conexión a BD (PostgreSQL + Redis)
- ✅ Health checks de microservicios
- ✅ API Gateway funcionando
- ✅ Frontend accesible
- ✅ Flujo completo: Frontend → Gateway → Catalog → BD

## 📡 Variables de Entorno

### Frontend (.env)

```env
# API Gateway
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1

# WebSocket Tracking
NEXT_PUBLIC_WS_URL=ws://localhost:8083

# Auth (local)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=dev-secret-change-in-production-min-32-chars-long
JWT_SECRET=jwt-secret-change-in-production-min-32-chars

# Database (para auth local con Prisma)
DATABASE_URL=postgresql://postgres:postgres_dev_2026@localhost:5432/vasos_ecommerce
```

### Microservicios

Cada servicio recibe:
```env
DB_HOST=postgres
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres_dev_2026
DB_NAME=vasos_ecommerce
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026
```

## 🔐 Flujo de Autenticación

1. **Usuario hace login en Frontend** → `/app/(auth)/login/page.tsx`
2. **Frontend valida con Prisma** → `actions/auth.ts`
3. **Se genera JWT** → `lib/jwt.ts` (HS256)
4. **JWT se guarda en cookie** → `auth_token` (httpOnly)
5. **Requests al backend incluyen JWT** → `api-client.ts` agrega header `Authorization: Bearer <token>`
6. **API Gateway valida JWT** → `middleware/auth.go`
7. **Gateway agrega headers para servicios downstream** → `X-User-ID`, `X-User-Email`, `X-User-Role`

## 🛒 Flujo de Compra Completo

### 1. Listar Productos

```typescript
// Frontend
const products = await getProducts({ page: 1, limit: 20 });

// HTTP: GET http://localhost:8080/api/v1/products?page=1&limit=20
// Gateway → Catalog Service (8081)
// Catalog → PostgreSQL (catalog.products)
// Catalog → Redis (cache check)
```

### 2. Agregar al Carrito

```typescript
// Frontend (con JWT)
await addToCart(productId, quantity, price);

// HTTP: POST http://localhost:8080/api/v1/cart/items
// Gateway → Order Service (8082)
// Order → Redis (cart:user_id)
```

### 3. Crear Orden

```typescript
// Frontend (con JWT)
const order = await createOrder({
  delivery_address: "Av. Libertador 1234",
  latitude: -33.4489,
  longitude: -70.6693
});

// HTTP: POST http://localhost:8080/api/v1/orders
// Gateway → Order Service (8082)
// Order → PostgreSQL transaction:
//   - INSERT orders.orders
//   - INSERT orders.order_items
//   - UPDATE catalog.products (stock)
//   - INSERT logistics.shipments
// Order → Redis (clear cart)
```

### 4. Tracking en Tiempo Real

```typescript
// Frontend (WebSocket)
const ws = new TrackingWebSocket(shipmentId, (update) => {
  console.log('New location:', update.latitude, update.longitude);
});
ws.connect();

// WebSocket: ws://localhost:8083/ws/track/1
// Tracking Service streams GPS updates
```

## 🧪 Testing de Integración

### 1. Verificar Productos (público)

```bash
curl http://localhost:8080/api/v1/products | jq
```

### 2. Login y obtener JWT

```bash
# Login (frontend maneja esto)
# Copia el JWT de la cookie auth_token
JWT="<tu_jwt_token>"
```

### 3. Agregar al carrito (protegido)

```bash
curl -X POST http://localhost:8080/api/v1/cart/items \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 1,
    "quantity": 2,
    "price": 1990
  }'
```

### 4. Ver carrito

```bash
curl http://localhost:8080/api/v1/cart \
  -H "Authorization: Bearer $JWT" | jq
```

### 5. Crear orden

```bash
curl -X POST http://localhost:8080/api/v1/orders \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "delivery_address": "Av. Libertador 1234, Santiago",
    "latitude": -33.4489,
    "longitude": -70.6693
  }' | jq
```

## 📊 Monitoreo

### Ver logs de todo

```bash
docker-compose logs -f
```

### Ver logs por servicio

```bash
# API Gateway
docker-compose logs -f api-gateway

# Catalog
docker-compose logs -f catalog-service

# Order
docker-compose logs -f order-service

# Tracking
docker-compose logs -f tracking-service
```

### Ver estado de servicios

```bash
docker-compose ps
```

### Verificar salud

```bash
# Script automatizado
./verify-integration.sh

# Manual
curl http://localhost:8080/health  # API Gateway
curl http://localhost:8081/ready   # Catalog (verifica BD + Redis)
curl http://localhost:8082/ready   # Order
curl http://localhost:8083/ready   # Tracking
```

## 🐛 Troubleshooting

### Frontend no conecta con backend

```bash
# Verifica que API Gateway esté corriendo
curl http://localhost:8080/health

# Verifica variables de entorno en frontend
docker-compose exec frontend env | grep NEXT_PUBLIC_API_URL

# Reinicia frontend
docker-compose restart frontend
```

### Microservicio no conecta con BD

```bash
# Verifica PostgreSQL
docker exec vasos-postgres pg_isready -U postgres

# Verifica conexión desde servicio
docker-compose exec catalog-service env | grep DB_HOST

# Revisa logs
docker-compose logs catalog-service | grep -i "error\|connect"
```

### WebSocket no conecta

```bash
# Verifica que Tracking Service esté corriendo
curl http://localhost:8083/health

# Prueba WebSocket con wscat
npm install -g wscat
wscat -c ws://localhost:8083/ws/track/1
```

### Rate limiting excedido

```bash
# Limpiar rate limits en Redis
docker exec vasos-redis redis-cli -a redis_dev_2026 FLUSHDB

# O esperar 1 minuto (TTL automático)
```

## 📚 Referencias

- [docker-compose.yml](/home/diego/Documentos/GitHub/VentaVasosEcommerce/docker-compose.yml) - Configuración completa
- [API Gateway](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Servicios/api-gateway/README.md)
- [Catalog Service](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Servicios/catalog-service/README.md)
- [Order Service](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Servicios/order-service/README.md)
- [Tracking Service](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Servicios/tracking-service/README.md)
- [Frontend Services](/home/diego/Documentos/GitHub/VentaVasosEcommerce/Front/src/services/)

---

**Última actualización:** 17 de febrero de 2026  
**Estado:** ✅ Integración completa funcional
