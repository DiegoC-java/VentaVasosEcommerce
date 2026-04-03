# Documentación: Plataforma de Ecommerce de Vasos - Escala Nacional Chile

**Última actualización:** 16 de febrero de 2026  
**Audiencia:** 17 millones de chilenos (potencial)  
**Picos de tráfico:** 1-9 millones de usuarios activos simultáneos

---

## 1. Visión General del Proyecto

### Objetivo
Plataforma de ecommerce especializada en venta de vasos de un único proveedor, con capacidad de servir la demanda nacional chilena (17M habitantes) y escalar a millones de usuarios activos simultáneos.

### Diferenciador Crítico
**Tracking logístico en tiempo real (GPS)** gestionado por flota propia del proveedor, con actualizaciones de posición cada 30 segundos.

### Modelo de Negocio
- Monoproveedor (no es marketplace como Mercado Libre, es marca propia)
- Transporte integrado (flota del proveedor)
- Objetivo: Venta directa sin intermediarios

---

## 2. Stack Tecnológico (Hard Constraints)

### Backend
- **Lenguaje:** Go (Golang) v1.21+
- **Justificación:** Concurrencia nativa con Goroutines, bajo consumo de memoria, ideal para APIs de alto rendimiento

### Frontend
- **Framework:** React.js con TypeScript (y Next.js para SSR/Page generation)
- **Estilos:** CSS Tailwind + Styled Components
- **Mapas:** Leaflet o MapLibre para tracking en tiempo real
- **Validación:** Zod o Yup para schemas

### Base de Datos
- **Primaria:** PostgreSQL (Relacional, ACID, escalable)
- **ORM:** Prisma (genera clientes para Go y TypeScript)
- **Sincronización:** Replicas de lectura para distribución geográfica (Valparaíso, Santiago, Concepción)

### Caching & Real-time
- **Cache:** Redis (Pub/Sub, sesiones, caché de productos)
- **WebSocket Server:** Go con Gorilla WebSocket (para tracking en tiempo real)
- **Message Queue:** RabbitMQ o NATS (fallback para Redis Pub/Sub)

### Infraestructura & DevOps
- **Containerización:** Docker (multi-stage builds)
- **Orquestación:** Kubernetes (K8s) en AWS/Azure/GCP
- **Monitoreo:** Prometheus + Grafana + ELK Stack (Elasticsearch, Logstash, Kibana)
- **CI/CD:** GitHub Actions o GitLab CI

---

## 3. Arquitectura de Microservicios

La plataforma se divide en **servicios independientes**, cada uno deployable y escalable por separado.

```
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway (Kong/NGINX)                 │
│              Rate Limiting, Auth, Load Balancing             │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┬────────────┐
        │            │            │            │
   ┌────▼────┐  ┌───▼────┐ ┌────▼───┐   ┌───▼────┐
   │  Order  │  │Catalog │ │Tracking│   │Notif.  │
   │Service  │  │Service │ │Service │   │Service │
   │ (Go)    │  │ (Go)   │ │ (Go)   │   │ (Go)   │
   └────┬────┘  └───┬────┘ └────┬───┘   └────────┘
        │           │            │
        └───────────┴────────────┘
             │
      ┌──────▼──────┐
      │  PostgreSQL │
      │   + Redis   │
      └─────────────┘
```

### A. Order Service (Go)
**Responsabilidades:**
- Gestión de carrito de compras
- Creación y procesamiento de órdenes
- Checkout y validación de inventario
- Integración con pasarela de pagos

**Eventos Publicados:**
- `order.created` (tras pago exitoso)
- `order.confirmed` (post-validación)
- `order.cancelled`

**Endpoints:**
- `POST /orders` - Crear orden
- `GET /orders/:id` - Obtener detalles de orden
- `PUT /orders/:id/status` - Actualizar estado
- `POST /cart/items` - Agregar al carrito

---

### B. Tracking & Logistics Service (Go) ⭐ [CRÍTICO]
**El módulo más complejo del sistema.**

**Responsabilidades:**
- Recepción de coordenadas GPS del camión cada 30 segundos
- Gestión de estados de envío
- Cálculo de ETA (Estimated Time of Arrival)
- WebSocket para actualizaciones en tiempo real
- Optimización de rutas (algoritmo de dijkstra/A*)

**Estados del Envío:**
```
PENDING → PACKING → SHIPPED → IN_TRANSIT → DELIVERED
   ↓                                           ↑
   └───────────── CANCELLED/RETURNED ─────────┘
```

**Endpoints:**
- `POST /shipments/:id/location` - Recibir ubicación del camión
- `GET /shipments/:id` - Obtener estado y ubicación actual
- `WS /tracking/:shipmentId` - WebSocket para tracking en vivo

**Base de Datos:**
- `shipments` - Tabla principal
- `shipment_updates` - Log histórico de GPS (geoindexado)
- `routes` - Rutas optimizadas

---

### C. Catalog Service (Go)
**Responsabilidades:**
- Lectura/escritura de catálogo de vasos
- Gestión de stock
- Filtros (material, color, capacidad, precio)
- Caché agresivo para soportar millones de lecturas

**Features:**
- Search avanzado con Elasticsearch (opcional, escalable)
- Replicación en caché para acelerar lecturas
- Invalidación inteligente de caché en updates

**Endpoints:**
- `GET /products` - Listar con filtros, paginación
- `GET /products/:id` - Detalles del producto
- `POST /products` - Admin: Crear producto
- `PUT /products/:id` - Admin: Actualizar

---

### D. Notification Service (Go)
**Responsabilidades:**
- Consumer de eventos de Order y Tracking Services
- Envío de emails (transaccionales)
- Push notifications (app mobile)
- SMS (código de confirmación, alertas de entrega)

**Integraciones:**
- SendGrid/SES para emails
- Firebase Cloud Messaging (FCM) para push
- Twilio para SMS

**Eventos Consumidos:**
- `order.created` → Email de confirmación
- `shipment.shipped` → Email + push "Tu pedido fue despachado"
- `tracking.location_update` → Push de ubicación (si usuario lo permite)

---

## 4. Diseño de Base de Datos

### Esquema Prisma

```prisma
// User: Clientes, Administratores, Conductores
model User {
  id            Int      @id @default(autoincrement())
  email         String   @unique
  passwordHash  String
  role          Role     @default(CUSTOMER)
  firstName     String
  lastName      String
  phone         String?
  address       String?
  city          String
  region        String
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  orders        Order[]
  shipments     Shipment[] @relation("driver")

  @@index([email])
  @@index([role])
}

enum Role {
  CUSTOMER
  ADMIN
  DRIVER
  SUPPORT
}

// Product: Vasos y sus variantes
model Product {
  id            Int      @id @default(autoincrement())
  sku           String   @unique
  name          String
  description   String   @db.Text
  basePriceClp  Decimal  @db.Decimal(10, 2) // Precio en CLP
  stock         Int      @default(0)
  material      String   // "vidrio", "plástico", "cerámica"
  capacity      Int      // Capacidad en ml
  color         String
  images        String[] // URLs de imágenes
  rating        Float    @default(0)
  reviews       Int      @default(0)
  dynamicPrices DynamicPrice[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  orderItems    OrderItem[]

  @@index([material])
  @@index([capacity])
  @@index([stock])
  @@fulltext([name, description]) // Para búsqueda full-text en PostgreSQL
}

// Order: Órdenes de compra
model Order {
  id              Int      @id @default(autoincrement())
  userId          Int
  user            User     @relation(fields: [userId], references: [id])
  orderNumber     String   @unique // Para mostrar al cliente
  status          OrderStatus @default(PENDING)
  currencyCode    String   @default("CLP") // "CLP", "UYU", "ARS" (future)
  totalAmount     Decimal  @db.Decimal(12, 2) // En la moneda del order
  shippingCost    Decimal  @db.Decimal(10, 2)
  taxAmount       Decimal  @db.Decimal(10, 2)
  items           OrderItem[]
  shipment        Shipment?
  paymentId       String?  // ID de pasarela de pagos (Webpay/Stripe)
  paymentStatus   PaymentStatus @default(PENDING)
  region          String   // "SANTIAGO", "VALPARAISO", etc (para dynamic pricing)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  estimatedDelivery DateTime?
  lockedAt        DateTime? // Cuándo se confirmó el precio (anti-race condition)

  @@index([userId])
  @@index([status])
  @@index([createdAt])
  @@index([region])
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
  RETURNED
}

enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

// OrderItem: Items dentro de una orden
model OrderItem {
  id            Int      @id @default(autoincrement())
  orderId       Int
  order         Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId     Int
  product       Product  @relation(fields: [productId], references: [id])
  quantity      Int
  unitPrice     Decimal  @db.Decimal(10, 2)
  subtotal      Decimal  @db.Decimal(12, 2)

  @@index([orderId])
  @@index([productId])
}

// Shipment: Envío asociado a una orden
model Shipment {
  id              Int      @id @default(autoincrement())
  trackingId      String   @unique
  orderId         Int      @unique
  order           Order    @relation(fields: [orderId], references: [id])
  driverId        Int?
  driver          User?    @relation("driver", fields: [driverId], references: [id])
  status          ShipmentStatus @default(PENDING)
  currentLat      Float?   // Lat actual
  currentLng      Float?   // Lng actual
  destLat         Float    // Lat destino
  destLng         Float    // Lng destino
  estimatedETA    DateTime?
  actualDelivery  DateTime?
  returns         Return[] // Devoluciones asociadas
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  updates         ShipmentUpdate[]

  @@index([trackingId])
  @@index([status])
  @@index([driverId])
  @@index([createdAt])
}

enum ShipmentStatus {
  PENDING
  PACKING
  SHIPPED
  IN_TRANSIT
  DELIVERED
  RETURN_REQUESTED  // Cliente solicitó devolución
  RETURN_APPROVED   // Admin/Auto aprobó
  RETURN_PICKED_UP  // Driver fue a buscar
  REFUNDED          // Dinero devuelto
  CANCELLED
}

enum ReturnReason {
  DEFECTIVE
  WRONG_ITEM
  NOT_AS_DESCRIBED
  CHANGED_MIND
  DAMAGED_IN_SHIPPING
}

// ShipmentUpdate: Log histórico de GPS
model ShipmentUpdate {
  id          Int       @id @default(autoincrement())
  shipmentId  Int
  shipment    Shipment  @relation(fields: [shipmentId], references: [id], onDelete: Cascade)
  latitude    Float
  longitude   Float
  accuracy    Float?    // Precisión del GPS en metros
  speed       Float?    // Velocidad en km/h
  heading     Int?      // Dirección en grados
  timestamp   DateTime  @default(now())

  @@index([shipmentId])
  @@index([timestamp])
  @@spatial(latitude, longitude) // GIS index para consultas geográficas
}

// Return: Manejo de devoluciones
model Return {
  id              Int         @id @default(autoincrement())
  returnNumber    String      @unique
  shipmentId      Int
  shipment        Shipment    @relation(fields: [shipmentId], references: [id])
  reason          ReturnReason
  description     String      @db.Text
  status          ShipmentStatus @default(RETURN_REQUESTED)
  inspectionPhotos String[]    // URLs de fotos del envase
  inspectionNotes String?     @db.Text
  refundAmount    Decimal     @db.Decimal(12, 2)
  refundStatus    PaymentStatus @default(PENDING)
  refundId        String?     // ID del reembolso en pasarela
  pickupLocation  String?     // Dirección donde driver recoge
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  @@index([shipmentId])
  @@index([status])
  @@index([createdAt])
}

// DynamicPrice: Precios dinámicos por región/hora/demanda
model DynamicPrice {
  id              Int       @id @default(autoincrement())
  productId       Int
  product         Product   @relation(fields: [productId], references: [id])
  region          String    // "VALPARAISO", "SANTIAGO", etc
  basePrice       Decimal   @db.Decimal(10, 2)
  adjustedPrice   Decimal   @db.Decimal(10, 2)
  demandMultiplier Float    @default(1.0) // 1.2 = +20%
  stockLevel      Int       // Stock disponible en región
  isActive        Boolean   @default(true)
  validFrom       DateTime
  validUntil      DateTime
  reason          String    // "LOW_STOCK", "HIGH_DEMAND", "PROMOTIONAL"
  createdAt       DateTime  @default(now())

  @@index([productId])
  @@index([region])
  @@index([validFrom, validUntil])
  @@unique([productId, region, validFrom])
}
```

---

## 5. Reglas de Escalabilidad (K8s & Performance)

### 5.1 Principios de Diseño Stateless
- **Todos los microservicios deben ser stateless** → Replicables horizontalmente en K8s
- **Sesiones en Redis**, no en memoria local
- **Uploads to S3/Cloud Storage**, no en filesystem local

### 5.2 Optimización de Concurrencia
- **Go:** Usar Goroutines para tasks no-bloqueantes (logging, analytics, notifications)
- **Evitar:** Queries bloqueantes, locking sincrónico
- **Connection Pooling:** PgBouncer para PostgreSQL (max 100 conexiones por pod)

### 5.3 Escalado de Base de Datos
- **Read Replicas:** 2-3 réplicas de PostgreSQL en zonas diferentes
- **Sharding:** Particionar por región (valor) si supera 100GB
- **Backups:** WAL archiving + snapshots diarios

### 5.4 Caché Strategy
```
Aplicación → Redis → PostgreSQL
   │
   └─ Cache-Aside Pattern
      - GET /products/:id
        1. Buscar en Redis
        2. Si no existe, buscar en DB
        3. Guardar 1 hora en Redis
```

### 5.5 Rate Limiting
- **Por IP:** 100 req/min (prevenir DDoS)
- **Por Usuario:** 500 req/min (autenticado)
- **Por Endpoint:** GET /search: 50 req/min (costoso)
- **Implementación:** Redis + algoritmo Token Bucket

### 5.6 Métricas Clave K8s
```yaml
# Horizontal Pod Autoscaling
HPA:
  minReplicas: 3
  maxReplicas: 20
  targetCPU: 70%
  targetMemory: 80%
```

---

## 6. Instrucciones para Desarrollo

### 6.1 Type Safety
- **Backend (Go):** Tipos fuertes, no usar `interface{}`
- **Frontend (TypeScript):** `strict: true` en tsconfig, no usar `any`
- **API Contracts:** Generar tipos desde OpenAPI/Swagger

### 6.2 Error Handling
**Go:**
```go
if err != nil {
    log.WithError(err).Error("failed to create order")
    return nil, errors.New("internal server error")
}
```

**TypeScript:**
```typescript
try {
  const result = await orderService.create(order);
} catch (error) {
  logger.error('Order creation failed', error);
  return { error: 'Failed to create order' };
}
```

### 6.3 Testing Requirements
- **Unit Tests:** Mínimo 80% de cobertura
- **Integration Tests:** APIs con BD real
- **Load Tests:** Simular 1M+ usuarios con K6 o Locust
- **E2E Tests:** Playwright/Cypress para flujo de checkout

### 6.4 Code Quality
- **Linting:** golangci-lint (Go), ESLint (TypeScript)
- **Formatting:** `gofmt`, `prettier`
- **API Documentation:** Swagger/OpenAPI
- **Architecture Design:** C4 Model para documentar

### 6.5 Dynamic Pricing & Inventory Management

**Problema:** Stock bajo en hora pico = overselling o pérdida de ventas

**Solución: DynamicPrice Service**

```typescript
// Backend: Calcular precio en tiempo real
app.get('/products/:id/price', async (req, res) => {
  const { region, timestamp } = req.query;
  
  // 1. Obtener precio base de Redis
  let basePrice = await redis.get(`product:${id}:base_price`);
  if (!basePrice) {
    basePrice = await db.product.price.where({ id });
    await redis.setex(`product:${id}:base_price`, 3600, basePrice);
  }
  
  // 2. Consultar DynamicPrice actula
  const dynamic = await db.dynamicPrice.findFirst({
    where: {
      productId: id,
      region,
      validFrom: { lte: timestamp },
      validUntil: { gte: timestamp },
      isActive: true
    }
  });
  
  // 3. Retornar con multiplicador
  const finalPrice = dynamic 
    ? basePrice * dynamic.demandMultiplier
    : basePrice;
    
  return res.json({ finalPrice, appliedMultiplier: dynamic?.demandMultiplier || 1.0 });
});
```

**Ajuste Automático (Background Job, cada 5 minutos):**

```go
func (svc *CatalogService) AdjustDynamicPrices(ctx context.Context) error {
    // 1. Obtener top 10 productos por región
    topProducts := svc.db.QueryContext(ctx, `
        SELECT product_id, COUNT(*) as demand_rate
        FROM order_items
        WHERE created_at > NOW() - INTERVAL '1 hour'
        GROUP BY product_id
        ORDER BY demand_rate DESC
        LIMIT 10
    `)
    
    for _, product := range topProducts {
        // 2. Calcular multiplicador
        stockLevel := svc.getStockLevel(product.ID)
        demandRate := product.DemandRate
        
        multiplier := 1.0
        if stockLevel < 10 && demandRate > 100 {
            multiplier = 1.2  // +20%
        } else if stockLevel < 5 && demandRate > 500 {
            multiplier = 1.5  // +50%
        }
        
        // 3. Crear/Actualizar DynamicPrice
        svc.db.DynamicPrice.UpsertContext(ctx, &DynamicPrice{
            ProductID: product.ID,
            AdjustedPrice: basePrice * multiplier,
            DemandMultiplier: multiplier,
            Reason: "LOW_STOCK",
            ValidFrom: time.Now(),
            ValidUntil: time.Now().Add(1 * time.Hour),
        })
    }
    
    return nil
}
```

**Race Condition Fix: Lock de Precio**

```typescript
// Frontend: Lock precio en carrito
const addToCart = async (productId: number) => {
  const response = await fetch(`/api/cart/items`, {
    method: 'POST',
    body: JSON.stringify({
      productId,
      quantity: 1,
      lockedPrice: currentPrice, // ← Capturar precio AHORA
      lockedAt: new Date()
    })
  });
};

// Backend: Validar precio al checkout
app.post('/orders', async (req, res) => {
  const order = req.body;
  const now = new Date();
  
  // Si el precio fue capturado hace > 15 minutos, actualizar
  for (const item of order.items) {
    const lockAge = (now - item.lockedAt) / 1000 / 60;
    
    if (lockAge > 15) {
      const newPrice = await getPriceForProduct(item.productId, order.region);
      if (Math.abs(newPrice - item.lockedPrice) > newPrice * 0.1) { // >10% cambio
        return res.status(409).json({
          error: 'Price changed',
          newPrice,
          message: 'El precio ha cambiado. Revisa tu carrito.'
        });
      }
    }
  }
  
  // ... continue with order creation
});
```

---

### 6.6 Multi-Currency & Regional Support

**Estrategia:**

1. **Moneda Principal:** CLP (Chile)
2. **Preparación:** `currencyCode` en Order para expansión futura (Perú: PEN, Argentina: ARS)
3. **Conversión:** Usar tasas de cambio en caché (actualizar c/15 min)

```typescript
// Frontend: Mostrar precio según región
const PriceDisplay = ({ product, userRegion }) => {
  const [price, setPrice] = useState(null);
  const [currency, setCurrency] = useState('CLP');
  
  useEffect(() => {
    fetch(`/api/products/${product.id}/price?region=${userRegion}`)
      .then(r => r.json())
      .then(({ finalPrice, currency: cur }) => {
        setPrice(finalPrice);
        setCurrency(cur);
      });
  }, [userRegion]);
  
  return (
    <div>
      ${price?.toLocaleString('es-CL')} {currency}
    </div>
  );
};
```

```go
// Backend: Tasa de cambio en Redis
func (svc *CatalogService) GetExchangeRate(ctx context.Context, from, to string) (float64, error) {
    cacheKey := fmt.Sprintf("exchange:%s:%s", from, to)
    
    // 1. Buscar en cache
    cached, err := svc.redis.Get(ctx, cacheKey).Result()
    if err == nil {
        return strconv.ParseFloat(cached, 64)
    }
    
    // 2. Si no existe, consultar API externa (ej: Open Exchange Rates)
    rate, err := svc.externalAPI.GetRate(from, to)
    if err != nil {
        return 1.0, err // Fallback
    }
    
    // 3. Guardar 15 minutos en cache
    svc.redis.SetEX(ctx, cacheKey, fmt.Sprintf("%f", rate), 15*time.Minute)
    return rate, nil
}
```

---

### 6.7 Docker Best Practices
```dockerfile
# Multi-stage: Builders + Runtime
FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o server .

FROM alpine:latest
RUN apk --no-cache add ca-certificates curl
COPY --from=builder /app/server .
HEALTHCHECK --interval=10s CMD curl -f http://localhost:8080/health
CMD ["./server"]
```

### 6.6 K8s Ready (Health Checks)
```yaml
apiVersion: v1
kind: Deployment
metadata:
  name: order-service
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: order-service
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
```

---

## 7. Flujo de Tracking en Tiempo Real (Workflow)

### 7.1 Secuencia de Eventos

```
┌──────────────────────────────────────────────────────────┐
│ 1. CAMIÓN (Mobile App en Driver)                         │
│    - GPS activado                                         │
│    - Envía ubicación cada 30 segundos                    │
└────────────┬─────────────────────────────────────────────┘
             │ POST /tracking/shipments/:id/location
             │ { lat: -33.8688, lng: -151.2093, speed: 45 }
             ▼
┌──────────────────────────────────────────────────────────┐
│ 2. TRACKING SERVICE (Go)                                 │
│    - Valida GPS (rango válido, no outliers)             │
│    - Actualiza shipment en DB                            │
│    - Calcula ETA (A* algorithm)                          │
│    - Publica en Redis Pub/Sub                            │
└────────┬──────────────────────────────────────────────────┘
         │ PUBLISH tracking:shipment:123 { lat, lng, eta }
         │
    ┌────┴─────────────────┐
    │                      │
    ▼                      ▼
┌──────────────┐  ┌──────────────────┐
│  Redis Pub/  │  │ Notification     │
│  Sub Broker  │  │ Service (consume)│
└──────┬───────┘  └──────────────────┘
       │ SUBSCRIBE tracking:*
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│ 3. FRONTEND (React + WebSocket)                          │
│    - Conecta a: WS://api.vasos.cl/tracking/:shipmentId  │
│    - Recibe: { lat, lng, eta, status }                  │
│    - Renderiza: Pin en mapa (Leaflet)                   │
│    - Actualiza: "Entrega en 12 minutos"                 │
└──────────────────────────────────────────────────────────┘
```

### 7.2 Detalle Técnico del WebSocket

**Plan de la Conexión:**
1. Cliente conecta a `ws://api.vasos.cl/ws/tracking/:shipmentId`
2. Server valida token JWT
3. Server suscribe a Redis: `tracking:shipment:{id}`
4. Cada 30s: nuevas coords llegan → Redis publica → WebSocket envía al cliente
5. Cliente renderiza en tiempo real
6. Si conexión cae > 3seg, fallback a polling (5s)

**Actualización Frontend:**
```typescript
useEffect(() => {
  let ws = null;
  let pollInterval = null;

  const connectWebSocket = () => {
    ws = new WebSocket(`ws://api.vasos.cl/ws/tracking/${shipmentId}`);
    
    ws.onmessage = (event) => {
      const { lat, lng, eta } = JSON.parse(event.data);
      setMapCenter([lat, lng]);
      setETA(new Date(eta));
      setIsLive(true);
    };
    
    ws.onerror = () => {
      setIsLive(false);
      // Fallback a polling
      if (!pollInterval) {
        pollInterval = setInterval(() => {
          fetch(`/api/shipments/${shipmentId}`)
            .then(r => r.json())
            .then(data => {
              setMapCenter([data.currentLat, data.currentLng]);
              setETA(new Date(data.estimatedETA));
            });
        }, 5000);
      }
    };
  };
  
  connectWebSocket();
  return () => {
    ws?.close();
    clearInterval(pollInterval);
  };
}, [shipmentId]);
```

---

## 7.2.1 Inventory Locking (Prevenir Overselling)

**Problema:** 2 clientes compran simultáneamente el último vaso

**Solución: Distributed Lock con Redis Redlock**

```go
// inventoryService.go
type InventoryService struct {
    db *sql.DB
    redis *redis.Client
}

// Método con lock distribuido
func (svc *InventoryService) ReserveStock(ctx context.Context, productID int, quantity int) error {
    lockKey := fmt.Sprintf("inventory:lock:product:%d", productID)
    
    // 1. Adquirir lock distribuido (Redlock)
    lock := svc.redis.SetNX(ctx, lockKey, uuid.New().String(), 5*time.Second)
    if !lock.Val() {
        return errors.New("stock locked, try again")
    }
    defer svc.redis.Del(ctx, lockKey) // Liberar lock
    
    // 2. Validar stock dentro del lock
    var currentStock int
    err := svc.db.QueryRowContext(ctx, 
        "SELECT stock FROM products WHERE id = $1",
        productID,
    ).Scan(&currentStock)
    
    if currentStock < quantity {
        return errors.New("insufficient stock")
    }
    
    // 3. Decrementar stock (ATOMIC)
    _, err = svc.db.ExecContext(ctx,
        "UPDATE products SET stock = stock - $1 WHERE id = $2",
        quantity, productID,
    )
    
    return err
}

// Alternativa: Postgres Advisory Locks (más nativo)
func (svc *InventoryService) ReserveStockAdvisory(ctx context.Context, productID int, quantity int) error {
    // 1. Acquire advisory lock
    var locked bool
    err := svc.db.QueryRowContext(ctx, 
        "SELECT pg_advisory_lock($1)",
        productID,
    ).Scan(&locked)
    if err != nil {
        return err
    }
    defer func() {
        svc.db.QueryRowContext(ctx, "SELECT pg_advisory_unlock($1)", productID)
    }()
    
    // 2. Check & update (dentro del lock)
    var currentStock int
    err = svc.db.QueryRowContext(ctx,
        "SELECT stock FROM products WHERE id = $1 FOR UPDATE",
        productID,
    ).Scan(&currentStock)
    
    if currentStock < quantity {
        return errors.New("insufficient stock")
    }
    
    // 3. Update stock
    _, err = svc.db.ExecContext(ctx,
        "UPDATE products SET stock = stock - $1 WHERE id = $2",
        quantity, productID,
    )
    
    return err
}
```

**En el Checkout, aplicar:**

```go
// orderService.go
func (svc *OrderService) CreateOrder(ctx context.Context, order *Order) error {
    // 1. Antes de procesar pago, reservar stock
    for _, item := range order.Items {
        if err := svc.inventory.ReserveStock(ctx, item.ProductID, item.Quantity); err != nil {
            return errors.New("unable to reserve stock: " + err.Error())
        }
    }
    
    // 2. Si pago falla, liberar stock automáticamente (rollback)
    paymentResp, err := svc.webpay.Process(ctx, order)
    if err != nil {
        // Via trigger o manual: UPDATE products SET stock = stock + qty WHERE id = ?
        return errors.New("payment failed, stock released")
    }
    
    // 3. Marcar orden como CONFIRMED
    order.Status = OrderStatusConfirmed
    return svc.db.SaveOrder(ctx, order)
}
```

---

## 7.2.2 Webpay Reconciliation & Webhooks

**Flujo Crítico de Pagos:**

```
┌────────────────┐
│ Cliente paga   │
│ en Webpay UI   │
└────────┬───────┘
         │
         ▼
┌────────────────────────────────────┐
│ 1. Webpay callback → webhook        │
│    POST /webhooks/webpay/payment    │
│    { transaction_id, amount, status }│
└────────┬───────────────────────────┘
         │
         ▼
┌────────────────────────────────────┐
│ 2. Validar firma del webhook        │
│    (HMAC-SHA256 com Webpay secret)  │
└────────┬───────────────────────────┘
         │ ✗ Firma inválida
         ├──────────────────────→ Log + Alert
         │
         ✓ Firma OK
         │
         ▼
┌────────────────────────────────────┐
│ 3. Procesar orden                   │
│    - Actualizar BD                  │
│    - Reservar stock                 │
│    - Crear shipment                 │
└────────┬───────────────────────────┘
         │
         ▼
┌────────────────────────────────────┐
│ 4. Reconciliación (cada hora)       │
│    - Consultar "txs pendientes"     │
│    - Confrontar con BD              │
│    - Markear duplicadas             │
└────────────────────────────────────┘
```

**Implementación en Go:**

```go
// webhookService.go
type WebhookPayload struct {
    TransactionID string `json:"transaction_id"`
    OrderID       string `json:"order_id"`
    Amount        int    `json:"amount"` // En pesos
    Status        string `json:"status"` // "APPROVED", "DECLINED", etc
    Timestamp     int64  `json:"timestamp"`
    Signature     string `json:"signature"` // HMAC
}

func (svc *PaymentService) ValidateWebhook(payload []byte, signature string) bool {
    // Recrear firma con secret
    h := hmac.New(sha256.New, []byte(os.Getenv("WEBPAY_SECRET")))
    h.Write(payload)
    expectedSig := hex.EncodeToString(h.Sum(nil))
    
    return subtle.ConstantTimeCompare([]byte(signature), []byte(expectedSig)) == 1
}

func (svc *PaymentService) HandleWebpayWebhook(w http.ResponseWriter, r *http.Request) {
    body, _ := io.ReadAll(r.Body)
    
    var payload WebhookPayload
    json.Unmarshal(body, &payload)
    
    // 1. Validar firma
    if !svc.ValidateWebhook(body, payload.Signature) {
        http.Error(w, "invalid signature", http.StatusUnauthorized)
        svc.logger.Error("Invalid webhook signature", zap.String("transactionID", payload.TransactionID))
        return
    }
    
    // 2. Idempotencia: Verificar si ya procesamos
    existing, _ := svc.db.GetPaymentByTransactionID(r.Context(), payload.TransactionID)
    if existing != nil {
        // Ya procesado, retornar OK (Webpay puede reintentar)
        w.WriteHeader(http.StatusOK)
        return
    }
    
    // 3. Procesar según estado
    if payload.Status == "APPROVED" {
        order, _ := svc.db.GetOrderByID(r.Context(), payload.OrderID)
        
        // Actualizar estado de pago
        order.PaymentStatus = PaymentStatusCompleted
        order.Status = OrderStatusConfirmed
        order.PaymentID = payload.TransactionID
        svc.db.SaveOrder(r.Context(), order)
        
        // Crear shipment
        svc.logistics.CreateShipment(r.Context(), order)
        
        // Notificar cliente
        svc.notifications.SendOrderConfirmation(order.UserID, order.ID)
        
        // Log transacción
        svc.db.LogPayment(r.Context(), &Payment{
            OrderID:       order.ID,
            TransactionID: payload.TransactionID,
            Amount:        payload.Amount,
            Status:        "SUCCESS",
            ProcessedAt:   time.Now(),
        })
    } else if payload.Status == "DECLINED" {
        // Liberar stock
        order, _ := svc.db.GetOrderByID(r.Context(), payload.OrderID)
        for _, item := range order.Items {
            svc.inventory.ReleaseStock(r.Context(), item.ProductID, item.Quantity)
        }
        
        order.Status = OrderStatusCancelled
        order.PaymentStatus = PaymentStatusFailed
        svc.db.SaveOrder(r.Context(), order)
        
        // Notificar cliente
        svc.notifications.SendPaymentFailed(order.UserID, order.ID)
    }
    
    w.WriteHeader(http.StatusOK)
}

// Reconciliation Job (ejecuta cada hora)
func (svc *PaymentService) ReconcilePayments(ctx context.Context) error {
    // 1. Obtener transacciones pendientes de Webpay API
    pendingTxs, _ := svc.webpayAPI.GetPendingTransactions(ctx, time.Now().Add(-1*time.Hour))
    
    for _, tx := range pendingTxs {
        // 2. Buscar en nuestra BD
        existing, _ := svc.db.GetPaymentByTransactionID(ctx, tx.ID)
        
        if existing == nil {
            // Transacción perdida! (webhook no llegó)
            svc.logger.Warn("Orphan payment found", 
                zap.String("transactionID", tx.ID),
                zap.Int("amount", tx.Amount),
            )
            
            // Procesar retroactivamente
            svc.handleLostPayment(ctx, tx)
        } else if existing.Status != tx.Status {
            // Status mismatch (ej: nosotros tenemos PENDING, Webpay dice APPROVED)
            svc.logger.Error("Payment status mismatch",
                zap.String("transactionID", tx.ID),
                zap.String("ourStatus", existing.Status),
                zap.String("webpayStatus", tx.Status),
            )
            
            // Actualizar a verdad de fuente (Webpay)
            existing.Status = tx.Status
            svc.db.SavePayment(ctx, existing)
        }
    }
    
    return nil
}
```

**En Docker Compose (local testing):**

```yaml
services:
  webpay-mock:
    image: mockserver/mockserver:latest
    ports:
      - "1080:1080"
    environment:
      MOCKSERVER_INITIALIZATION_JSON_PATH: /config/webhooks.json
    volumes:
      - ./test/webpay-mock.json:/config/webhooks.json
```

---

## 7.2.3 Driver Fallback & Auto-Reassignment

**Problema:** Driver offline → pedido stuck indefinidamente

**Solución: Health Check + Queue**

```go
// trackingService.go
type DriverHealthMonitor struct {
    db       *sql.DB
    redis    *redis.Client
    logistics *LogisticsService
    logger   *zap.Logger
}

// Monitor ejecuta cada 30 segundos
func (m *DriverHealthMonitor) MonitorDrivers(ctx context.Context) error {
    // 1. Obtener todos los drivers con shipments activos
    activeShipments, _ := m.db.QueryContext(ctx, `
        SELECT s.id, s.driver_id, s.current_lat, s.current_lng,
               u.id, u.phone, u.email
        FROM shipments s
        JOIN users u ON s.driver_id = u.id
        WHERE s.status IN ('SHIPPED', 'IN_TRANSIT')
    `)
    defer activeShipments.Close()
    
    for activeShipments.Next() {
        var shipmentID, driverID, userID int
        var phone, email string
        var lat, lng float64
        
        activeShipments.Scan(&shipmentID, &driverID, &lat, &lng, &userID, &phone, &email)
        
        // 2. Verificar último ping del driver
        lastPingKey := fmt.Sprintf("driver:ping:%d", driverID)
        lastPing := m.redis.Get(ctx, lastPingKey).Val()
        
        lastPingTime, _ := time.Parse(time.RFC3339, lastPing)
        timeSinceLastPing := time.Since(lastPingTime)
        
        // 3. Si > 5 minutos sin ping, reasignar
        if timeSinceLastPing > 5*time.Minute {
            m.logger.Warn("Driver offline",
                zap.Int("driverID", driverID),
                zap.Duration("offlineFor", timeSinceLastPing),
            )
            
            m.reassignShipment(ctx, shipmentID, driverID, lat, lng)
        }
    }
    
    return nil
}

func (m *DriverHealthMonitor) reassignShipment(ctx context.Context, shipmentID int, offlineDriverID int, lat, lng float64) error {
    // 1. Buscar driver alternativo cercano (radio 5km)
    newDriver, _ := m.findNearbyDriver(ctx, lat, lng, excludeDriver=offlineDriverID)
    
    if newDriver != nil {
        // Reasignar
        m.db.ExecContext(ctx, `
            UPDATE shipments SET driver_id = $1 WHERE id = $2
        `, newDriver.ID, shipmentID)
        
        // Notificar nuevo driver
        m.sendPushNotification(ctx, newDriver.ID, "new assignment", shipmentID)
        m.sendSMS(ctx, newDriver.Phone, "Nuevo pedido asignado: ORD-123")
        
        m.logger.Info("Shipment reassigned",
            zap.Int("shipmentID", shipmentID),
            zap.Int("oldDriver", offlineDriverID),
            zap.Int("newDriver", newDriver.ID),
        )
    } else {
        // No hay driver disponible
        // Queue para siguiente disponible
        m.db.ExecContext(ctx, `
            UPDATE shipments SET status = 'PENDING' WHERE id = $1
        `, shipmentID)
        
        m.logger.Warn("No drivers available, requeued",
            zap.Int("shipmentID", shipmentID),
        )
    }
    
    return nil
}

func (m *DriverHealthMonitor) findNearbyDriver(ctx context.Context, lat, lng float64, excludeDriver int) (*Driver, error) {
    // Usar índice GIS de PostgreSQL
    var driver Driver
    err := m.db.QueryRowContext(ctx, `
        SELECT id, lat, lng, phone, email, active_shipments_count
        FROM users
        WHERE role = 'DRIVER'
        AND id != $1
        AND active_shipments_count < 3  -- Max 3 shipments por driver
        AND ST_DWithin(location, ST_Point($2, $3), 5000)  -- 5km
        ORDER BY active_shipments_count ASC, 
                 ST_Distance(location, ST_Point($2, $3)) ASC
        LIMIT 1
    `, excludeDriver, lng, lat).Scan(
        &driver.ID, &driver.Lat, &driver.Lng, &driver.Phone, &driver.Email, &driver.ActiveShipments,
    )
    
    return &driver, err
}

// Trigger en BD: actualizar last_ping cada vez que driver envía GPS
func (svc *TrackingService) UpdateLocation(ctx context.Context, driverID int, lat, lng float64) error {
    // 1. Guardar ubicación
    _, _ = svc.db.ExecContext(ctx, `
        UPDATE users SET last_ping = NOW() WHERE id = $1
    `, driverID)
    
    // 2. Cache para health monitor
    svc.redis.Set(ctx, fmt.Sprintf("driver:ping:%d", driverID), time.Now().Format(time.RFC3339), 10*time.Minute)
    
    // 3. Publicar en Redis Pub/Sub
    svc.redis.Publish(ctx, fmt.Sprintf("tracking:driver:%d", driverID), ...)
    
    return nil
}
```

**Integración en K8s:**

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: driver-health-monitor
spec:
  schedule: "*/1 * * * *"  # Cada minuto
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: monitor
            image: venta-vasos/logistics-monitor:latest
            command:
            - "/app/monitor"
            - "--health-check"
```

---

## 7.3 Devoluciones (Reverse Logistics)

**Flujo Completo:**

```
┌─────────────────────────────────────┐
│ 1. CLIENTE SOLICITA DEVOLUCIÓN      │
│    POST /orders/:id/returns          │
│    { reason, description }           │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 2. SISTEMA EVALÚA                   │
│    ✓ ID único: Return#20260216-xxx  │
│    ✓ Crea registro RETURN_REQUESTED │
│    ✓ Publica evento: return.created │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 3. AUTOMÁTICO/MANUAL: APROBACIÓN    │
│    if reason in [DEFECTIVE, ...]:   │
│      status = RETURN_APPROVED       │
│    else:                            │
│      pending admin review           │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 4. ASIGNAR DRIVER PARA PICK-UP      │
│    ✓ Busca driver cercano           │
│    ✓ Status = RETURN_PICKED_UP      │
│    ✓ Cliente sube fotos de envase   │
│    ✓ Driver inspecciona in situ     │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 5. PROCESAR REEMBOLSO               │
│    ✓ Si inspección OK:              │
│      trigger refund en Webpay       │
│    ✓ Status = REFUNDED              │
│    ✓ Notificar cliente (email)      │
└─────────────────────────────────────┘
```

**API Endpoints:**
- `POST /orders/:orderId/returns` - Solicitar devolución
- `GET /returns/:returnId` - Ver estado
- `POST /returns/:returnId/photos` - Subir fotos
- `PUT /returns/:returnId/inspect` - Driver inspecciona
- `POST /returns/:returnId/refund` - Procesar reembolso

**Tabla Return (Prisma):**
- `returnNumber`: Único para comunicaciones
- `inspectionPhotos`: Array de URLs (S3)
- `inspectionNotes`: Validación de daños
- `refundId`: Trackeo en pasarela

**Lógica de Validación:**
```go
func (svc *ReturnService) ValidateReturn(ctx context.Context, returnID int) error {
    r := fetchReturn(returnID)
    
    // Solo PENDING_INSPECTION o RETURN_PICKED_UP pueden ser refundadas
    if r.Status != ShipmentStatusReturnPickedUp {
        return errors.New("return not in valid state")
    }
    
    // Check: ¿Pasó 30 días desde compra?
    if time.Since(r.Shipment.Order.CreatedAt) > 30*24*time.Hour {
        return errors.New("return window expired")
    }
    
    // Queue reembolso
    return svc.QueueRefund(ctx, r)
}
```

---

## 8. Seguridad & Compliance (Updated)

### 8.1 Authentication & Authorization
- **JWT:** Tokens con expiration de 1 hora + refresh tokens (7 días)
- **2FA:** Obligatorio para admins y drivers
- **Role-Based Access Control (RBAC):**
  - CUSTOMER: Crear órdenes, ver tracking
  - DRIVER: Actualizar ubicación, cambiar estado de envío
  - ADMIN: Gestionar todo
  - SUPPORT: Leer datos, sin crear/actualizar

### 8.2 Encriptación
- **TLS 1.3:** Todas las conexiones
- **Datos Sensibles:** AES-256 en BD (PII)
- **Passwords:** Bcrypt con salt cost 12+

### 8.3 Validaciones
- **Input Validation:** Zod/Joi en ambos lados
- **SQL Injection:** Prisma ORM (parameterized queries)
- **CORS:** Restricción de dominios
- **CSRF:** Tokens en formularios

### 8.4 Compliance
- **GDPR:** Right to be forgotten, data portability
- **LOCALES (Chile):** Ley de Protección de Datos, Ley del Consumidor
- **PCI DSS:** Para datos de tarjetas (o usar tokenización de Webpay)
- **Auditoría:** Log todas las acciones de admin

---

## 9. Monitoreo & Observabilidad

### 9.1 Notificaciones Asincrónicas Escalables

**Problema:** Enviar 2M push notifications a las 21:00 = crash

**Solución: Queue de Mensajes con Consumer Pool**

```
Notification Service → RabbitMQ (Message Queue) → N Consumers (workers)
{
  event: "order.created",
  userId: 123,
  template: "order_confirmation",
  channels: ["email", "push", "sms"],
  priority: "HIGH",
  scheduledFor: "2026-02-16T21:00:00Z"
}
```

**Implementación en Go:**

```go
type NotificationService struct {
    rmq *amqp.Connection
    
    // Configurar consumers
    emailConsumers: 5   // Máx 5 emails concurrentes
    pushConsumers:  20  // Máx 20 push concurrentes
    smsConsumers:   3   // Máx 3 SMS concurrentes
}

func (svc *NotificationService) StartWorkers(ctx context.Context) error {
    // Iniciar workers con límites
    for i := 0; i < svc.emailConsumers; i++ {
        go svc.emailWorker(ctx)
    }
    
    for i := 0; i < svc.pushConsumers; i++ {
        go svc.pushWorker(ctx)
    }
    
    for i := 0; i < svc.smsConsumers; i++ {
        go svc.smsWorker(ctx)
    }
    
    return nil
}

// Email Worker con retry + dead letter queue
func (svc *NotificationService) emailWorker(ctx context.Context) {
    msgs, _ := svc.channel.Consume(
        "notifications.email",
        "",     // consumer tag
        false,  // auto-ack (manual ack)
        false,  // exclusive
        false,  // no-local
        false,  // no-wait
        nil,
    )
    
    for msg := range msgs {
        var notification Notification
        json.Unmarshal(msg.Body, &notification)
        
        // Retry logic
        retries := 0
        for retries < 3 {
            err := svc.sendEmail(ctx, notification)
            if err == nil {
                msg.Ack(false)
                break
            }
            
            retries++
            if retries >= 3 {
                // Dead letter queue
                svc.channel.Publish(
                    "notifications.dlq", // Exchange
                    "email",             // Routing key
                    false, false,
                    amqp.Publishing{
                        Body: msg.Body,
                        Headers: amqp.Table{
                            "x-death-count": retries,
                            "x-exception": err.Error(),
                        },
                    },
                )
                msg.Ack(false)
            }
            
            // Backoff exponencial
            time.Sleep(time.Second * time.Duration(math.Pow(2, float64(retries))))
        }
    }
}
```

**Priority Queue (Scheduler):**

```go
// Agrupar notificaciones por hora pico
func (svc *NotificationService) BatchNotifications(ctx context.Context) error {
    // Ejecuta cada hora
    ticker := time.NewTicker(1 * time.Hour)
    defer ticker.Stop()
    
    for range ticker.C {
        now := time.Now()
        
        // Buscar notificaciones programadas para ESTA hora
        pending := svc.db.QueryContext(ctx, `
            SELECT id, template, user_id, channels
            FROM notifications
            WHERE scheduled_for >= $1 AND scheduled_for < $2
            AND status = 'PENDING'
            AND priority = 'HIGH'
            ORDER BY created_at ASC
        `, now, now.Add(1*time.Hour))
        
        // Distribuir en tiempo en bloque (ej: 2M / 60 minutos = 33K/min)
        batchSize := len(pending) / 60
        
        for i, notif := range pending {
            // Stagger: enviar 1/60 cada minuto
            delay := time.Duration((i % 60) * 60 / batchSize) * time.Second
            
            svc.scheduleNotification(ctx, notif, time.Now().Add(delay))
        }
    }
}
```

**Frontend: Mostrar Notificaciones:**

```typescript
const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  
  useEffect(() => {
    // Conectar a SSE en lugar de polling
    const eventSource = new EventSource('/api/notifications/stream');
    
    eventSource.onmessage = (event) => {
      const notif = JSON.parse(event.data);
      setNotifications(prev => [notif, ...prev]);
      
      // Mostrar toast
      showToast(notif.message, notif.type);
    };
    
    return () => eventSource.close();
  }, []);
  
  return (
    <div className="notification-center">
      {notifications.map(notif => (
        <Toast key={notif.id} {...notif} />
      ))}
    </div>
  );
};
```

---

### 9.2 Logs (ELK Stack)
```json
{
  "timestamp": "2026-02-16T14:30:00Z",
  "service": "order-service",
  "level": "error",
  "message": "Payment failed",
  "context": {
    "orderId": "ORD-123456",
    "userId": 789,
    "paymentGateway": "webpay",
    "errorCode": "DECLINED"
  }
}
```

### 9.2 Métricas (Prometheus)
- Latencia P50/P95/P99
- Tasa de errores (5xx, 4xx)
- CPU/Memory por servicio
- Conexiones de BD pool
- Requests en Redis

### 9.3 Alertas
- Tasa de errores > 5%
- Latencia P95 > 500ms
- Pod restarts frecuentes
- DB conexiones > 90%

### 9.4 Load Testing & Performance Benchmarking

**Herramientas:**
- **K6:** Scripting simple, métricas en tiempo real
- **Locust:** Python, visual UI
- **JMeter:** Tradicional, más configuración

**Recomendación:** K6 (elegancia + Go)

**Escenarios de Test (K6 Script):**

```javascript
// k6-load-test.js
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Gauge, Counter } from 'k6/metrics';

// Métricas personalizadas
const errorRate = new Rate('errors');
const latency = new Trend('request_duration');
const activeUsers = new Gauge('active_users');
const totalOrders = new Counter('orders_created');

export const options = {
  stages: [
    // Fase 1: Ramp-up (0 → 1000 usuarios en 5 min)
    { duration: '5m', target: 1000 },
    // Fase 2: Pico (mantener 1000 × 10 min)
    { duration: '10m', target: 1000 },
    // Fase 3: Stress (escalar a 5000 × 5 min)
    { duration: '5m', target: 5000 },
    // Fase 4: Cool-down (5000 → 0 en 2 min)
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    'request_duration': ['p(95) < 500', 'p(99) < 1000'],
    'errors': ['rate < 0.05'], // <5% error rate
    'http_req_failed': ['rate < 0.05'],
  },
};

export default function () {
  const baseURL = 'https://api.vasos.cl';
  const token = 'Bearer ' + __ENV.AUTH_TOKEN; // Usar secret
  
  // Scenario 1: Homepage + Browse Products
  group('Homepage & Browse', () => {
    let res = http.get(`${baseURL}/products?limit=20`);
    checkResponse(res, 'Get products');
    latency.add(res.timings.duration, { scenario: 'browse' });
  });
  
  sleep(1);
  
  // Scenario 2: Product Detail + Add to Cart
  group('Product Detail & Cart', () => {
    const productId = 123; // O usar randomProductId()
    
    let res = http.get(`${baseURL}/products/${productId}`);
    checkResponse(res, 'Get product detail');
    
    res = http.post(
      `${baseURL}/cart/items`,
      JSON.stringify({ productId, quantity: 1 }),
      { headers: { Authorization: token, 'Content-Type': 'application/json' } }
    );
    checkResponse(res, 'Add to cart');
  });
  
  sleep(2);
  
  // Scenario 3: Checkout (solo 20% de usuarios)
  if (Math.random() < 0.2) {
    group('Checkout & Payment', () => {
      let res = http.post(
        `${baseURL}/orders`,
        JSON.stringify({
          items: [{ productId: 123, quantity: 2 }],
          shippingAddress: {
            street: '123 Main St',
            city: 'SANTIAGO',
            region: 'SANTIAGO',
          },
        }),
        { headers: { Authorization: token } }
      );
      
      checkResponse(res, 'Create order');
      if (res.status === 201) {
        totalOrders.add(1);
      }
      latency.add(res.timings.duration, { scenario: 'checkout' });
    });
  }
  
  // Scenario 4: Tracking (5% de usuarios si el pedido fue exitoso)
  if (Math.random() < 0.05) {
    group('Tracking', () => {
      let res = http.get(`${baseURL}/shipments/TRACK-ABC123`);
      checkResponse(res, 'Get tracking');
    });
  }
  
  activeUsers.add(1);
  sleep(5);
}

function checkResponse(res, name) {
  const isSuccess = check(res, {
    [`${name} status`]: (r) => r.status >= 200 && r.status < 300,
    [`${name} duration < 1s`]: (r) => r.timings.duration < 1000,
  });
  
  if (!isSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
}
```

**Ejecutar Test:**

```bash
# Local (small scale)
k6 run k6-load-test.js

# Cloud (distributed, en k6.io)
k6 cloud k6-load-test.js --vus 1000 --duration 20m

# Outputs
k6 run k6-load-test.js --out csv=results.csv
k6 run k6-load-test.js --out json=results.json
```

**Métricas a Monitorear:**

| Métrica | Target | Crítico |
|---------|--------|----------|
| P50 Latencia | <100ms | >500ms = ❌ |
| P95 Latencia | <300ms | >1000ms = ❌ |
| P99 Latencia | <500ms | >2000ms = ❌ |
| Error Rate | <1% | >5% = ❌ |
| Throughput | 10K req/s | <1K req/s = ⚠️ |
| CPU Usage | <70% | >85% = ⚠️ |
| Memory Usage | <80% | >90% = ⚠️ |
| DB Connection Pool | <80% | >90% = ⚠️ |

**Test de Tracking Real-time:**

```javascript
// k6-tracking-test.js - Simular múltiples drivers enviando GPS

import ws from 'k6/ws';
import { check } from 'k6';

export const options = {
  vus: 100, // 100 drivers simulados
  duration: '10m',
};

export default function () {
  const driverId = __VU; // Virtual User ID como driverId
  const shipmentId = 'TRACK-' + Math.floor(Math.random() * 1000);
  
  const url = `wss://api.vasos.cl/ws/tracking/${shipmentId}`;
  
  const params = {
    headers: {
      Authorization: 'Bearer ' + __ENV.AUTH_TOKEN,
    },
  };
  
  // Conectar a WebSocket
  let connectTime = new Date();
  let res = ws.connect(url, params, function (socket) {
    socket.on('open', () => {
      console.log(`Driver ${driverId} connected`);
    });
    
    socket.on('message', (data) => {
      check(data, {
        'Receive tracking data': (msg) => msg.length > 0,
      });
    });
    
    socket.on('close', () => {
      console.log(`Driver ${driverId} disconnected`);
    });
    
    // Enviar ubicación cada 3 segundos (para simplificar test)
    let messageCount = 0;
    const sendInterval = setInterval(() => {
      if (socket.readyState === ws.OPEN) {
        socket.send(
          JSON.stringify({
            driverId,
            latitude: -33.8688 + Math.random() * 0.1,
            longitude: -151.2093 + Math.random() * 0.1,
            speed: Math.random() * 80,
          })
        );
        messageCount++;
      }
    }, 3000);
    
    // Desconectar después de 5 mensajes
    setTimeout(() => {
      clearInterval(sendInterval);
      socket.close();
    }, 15000);
  });
  
  check(res, {
    'WebSocket connection successful': (r) => r && r.status === 101,
  });
}
```

**Detalle de Test Phases:**

```bash
# Fase 1: Smoke Test (validar que API responda)
k6 run --vus 10 --duration 1m k6-load-test.js

# Fase 2: Load Test (pico esperado = 100K usuarios)
k6 run --vus 100 --duration 10m k6-load-test.js

# Fase 3: Stress Test (2x pico = 200K usuarios)
k6 run --vus 200 --duration 15m k6-load-test.js

# Fase 4: Spike Test (5x pico = 500K usuarios por 1 min)
k6 run --stage 1s:1 --stage 1m:500 --stage 1s:0 k6-load-test.js

# Fase 5: Soak Test (mantener 50K usuarios × 24h)
k6 run --vus 50000 --duration 24h k6-load-test.js
```

**Resultado Expected (Post-Optimization):**
```
Checks............................ 99.8% ✓
Connections........................ 250K
Errors............................ 0.2%
P50 Latency....................... 85ms
P95 Latency....................... 280ms
P99 Latency....................... 450ms
Throughput........................ 12.3K req/s
```

---

### 9.5 Distributed Tracing (Jaeger)
- Rastrear request desde cliente hasta DB
- Identificar cuellos de botella

---

## 10. DevOps & Deployment

### 10.1 Ambientes
- **DEV:** Desarrolladores, BD sandbox, push automático
- **STAGING:** Réplica de prod, testing previo, manual
- **PRODUCTION:** Múltiples zonas, HA, backup

### 10.2 CI/CD Pipeline (GitHub Actions)
```yaml
- Lint & Tests (unit + integration)
- Build Docker images
- Push a registry (ECR/Docker Hub)
- Deploy a K8s staging
- Smoke tests
- Promote a prod (manual gate)
```

### 10.3 Zero-Downtime Deployment
- Rolling updates: 1 replica máx reemplazada por vez
- Readiness probes: No recibe tráfico hasta estar ready
- Blue-green deployment: Alternancia de versiones completas

### 10.4 Backup Strategy

**PostgreSQL Backups:**
- **WAL Archiving:** Continuous archiving a S3 (RPO = 30 segundos)
- **Full Backups:** Diarios a las 02:00 UTC (30 días retenidos)
- **Point-in-Time Recovery:** Restaurar a cualquier minuto en últimos 30 días
- **Comandos:**
  ```bash
  # Full backup
  pg_basebackup -D /backups/pg-$(date +%Y%m%d) -Ft -z
  
  # WAL archiving
  archive_command = 'test ! -f /mnt/backups/wal_archive/%f && cp %p /mnt/backups/wal_archive/%f'
  ```

**Redis Backups:**
- **RDB Snapshots:** Cada 6 horas a S3
- **AOF (Append Only File):** Cada 1 segundo (option: fsync everysec)
- **Replicación:** Master-Slave en diferentes zonas

**Validación:**
- **Test de Restore:** Quincenal en ambiente staging
- **Checklists:** Verificar integridad de datos + índices
- **PostgreSQL:** WAL archiving + snapshots diarios (30 días)
- **Redis:** RDB snapshots cada 6 horas
- **Código:** GitHub (versionado automáticamente)

---

## 11. Roadmap de Fases

### Fase 1: MVP (4-5 semanas)
- [ ] Catálogo básico de productos
- [ ] Carrito de compras
- [ ] Checkout + integración Webpay
- [ ] Tracking básico (sin WebSocket)
- [ ] Notificaciones por email + SMS
- [ ] Devoluciones (API + inspección)
- [ ] Smoke tests

### Fase 2: Tracking Real-time + Dynamic Pricing (2-3 semanas)
- [ ] WebSocket para GPS en vivo
- [ ] Mapa interactivo (Leaflet)
- [ ] ETA calculation (algoritmo A*)
- [ ] Push notifications (FCM)
- [ ] Dynamic Pricing Service
- [ ] Multi-currency support
- [ ] Load test: 100K usuarios

### Fase 3: Admin Dashboard + Devoluciones (2-3 semanas)
- [ ] Ver todas las órdenes
- [ ] Gestión de productos + dynamic prices
- [ ] Gestión de drivers + reasignación automática
- [ ] Reportes de ventas + analytics
- [ ] Admin panel de devoluciones (inspección, refunds)
- [ ] Reportes de retorno rate

### Fase 4: Escalabilidad & Observabilidad (3-4 semanas)
- [ ] Load testing completo (K6)
- [ ] Database read replicas (3 zonas)
- [ ] Redis Sentinel (HA)
- [ ] K8s HPA configuration + SLA monitoring
- [ ] ELK Stack setup (logs + alertas)
- [ ] Jaeger (distributed tracing)
- [ ] CDN para assets + caché agresivo

### Fase 5: Optimizaciones & Features Avanzadas (ongoing)
- [ ] Búsqueda avanzada (Elasticsearch)
- [ ] Recomendaciones (ML / Colaborativo)
- [ ] Auto-optimización de rutas (algoritmo Dijkstra)
- [ ] Marketplace de terceros (expansión futura)
- [ ] App móvil (React Native)
- [ ] Webhooks para integraciones externas

---

## 12. Estructura de Carpetas (Repo)

```
VentaVasosEcommerce/
├── DOC.md (este archivo)
├── docker-compose.yml (local dev)
├── kubernetes/ (configs K8s prod)
│   ├── ns-services.yaml
│   ├── order-service-deployment.yaml
│   ├── postgres-statefulset.yaml
│   ├── redis-deployment.yaml
│   ├── ingress.yaml
│   └── hpa.yaml
├── Backend-Go/ (Monorepo de servicios)
│   ├── order-service/
│   ├── logistics-service/
│   ├── catalog-service/
│   ├── notification-service/
│   └── shared/ (librerías comunes)
│       ├── models/
│       ├── middlewares/
│       └── utils/
├── Front/ (Frontend React)
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── store/ (Redux/Zustand)
│   │   └── styles/
│   └── Dockerfile
├── Test/ (E2E + Load testing)
├── .github/
│   └── workflows/
│       ├── ci.yaml
│       ├── deploy-staging.yaml
│       └── deploy-prod.yaml
└── README.md (guía rápido start)
```

---

## 13. Comandos Útiles para el Desarrollo

### Iniciar localmente
```bash
docker-compose up -d # Levanta: PG, Redis, mock APIs

# Terminal 1: Backend
cd Backend-Go && go run ./cmd/server

# Terminal 2: Frontend
cd Front && pnpm run dev

# Terminal 3: Tests
cd Test && pnpm run test:e2e
```

### Desplegar a Staging
```bash
git push origin feature/... # CI se triggeriza automáticamente
# Revisa en GitHub Actions → Deploy a Staging (manual gate)
```

### Desplegar a Producción (Canary)
```bash
# Manualmente desde CD pipeline
kubectl set image deployment/order-service \
  order-service=registry.com/order-service:v1.2.3 \
  --record

# Monitorar rollout
kubectl rollout status deployment/order-service
```

---

## 14. FAQs & Troubleshooting

### P: ¿Cómo escalar a 17M usuarios?
**R:** 
- Fase 1: 1K usuarios (single instance)
- Fase 2: 100K (3 replicas + read replicas)
- Fase 3: 1M (sharding por región)
- Fase 4: 17M (multi-region, CDN, edge computing)

### P: ¿El tracking comparte BD?
**R:** No. Tracking Service tiene su propia tabla `shipment_updates` geoindexada. Connection pool separado.

### P: ¿Cómo manejo picos de tráfico?
**R:** 
- HPA automático en K8s
- Rate limiting en Gateway
- Cache agresivo en Catalog
- Queue de emails/SMS asincrónico

### P: ¿Qué pasa si cae Redis?
**R:** 
- PubSub: Fallback a polling (5s) o RabbitMQ
- Session: Fallback a DB (lento)
- Cache: Queries directo a DB (mejor tener replicas)
- **Recomendación:** Redis Sentinel (HA)

---

## 15. Contacto & Iteración

Documento vivo. Actualizaciones:
- `git pull && check DOC.md` antes de iniciar sprint
- Cambios estructurales necesitan aprobación (Arch Review)
- Preguntas al equipo antes de desviar del stack propuesto

---

**Generado:** 16 de febrero de 2026  
**Versión:** 1.0  
**Status:** FINAL
