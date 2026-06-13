# Servicios — Chakana Glass

Microservicios Go del backend. Todos comparten el módulo `shared/` vía Go workspace (`go.work`).

---

## Mapa de servicios

| Servicio | Puerto interno | Responsabilidad |
|---|---|---|
| `api-gateway` | 8080 | Punto de entrada HTTP, autenticación JWT, enrutamiento a servicios internos |
| `catalog-service` | 8081 | Productos, stock, reseñas, favoritos, imágenes (MinIO) |
| `order-service` | 8082 | Carrito, órdenes, pagos MercadoPago, cupones, reportes PDF/CSV |
| `notification-service` | 8084 | Envío de emails vía Resend (consume eventos de Redis) |

## Infraestructura de soporte

| Servicio | Puerto | Uso |
|---|---|---|
| PostgreSQL 16 | 5432 | Base de datos principal |
| Redis 7 | 6379 | Caché y pub/sub entre servicios |
| MinIO | 9000 | Object storage para imágenes de productos |

---

## Estructura interna de cada servicio

```
<servicio>/
├── cmd/            # Entrypoint (main.go)
├── internal/       # Handlers, rutas, lógica de negocio
├── Dockerfile
├── go.mod
└── go.sum
```

## Módulo compartido (`shared/`)

Contiene código común referenciado por todos los servicios vía `replace` en `go.work`:

```
shared/
├── models/         # Structs de dominio: Order, Coupon, Shipment, etc.
├── jwt/            # Generación y validación de tokens JWT
├── middleware/     # Middleware de autenticación y roles
├── logger/         # Logger estructurado
├── response/       # Helpers para respuestas HTTP JSON
├── sanitize/       # Sanitización de inputs
├── redis/          # Cliente Redis compartido
└── database/       # Conexión a PostgreSQL
```

---

## api-gateway (:8080)

Único servicio expuesto públicamente. Responsabilidades:

- Validar JWT en headers de Authorization
- Propagar identidad del usuario (`X-User-ID`, `X-User-Role`) a servicios internos
- Proxy HTTP a `catalog-service`, `order-service` y `notification-service`
- Manejar CORS
- Servir `GET /health` y `GET /ready`

Los servicios internos confían en los headers propagados por el gateway; no validan JWT por su cuenta.

---

## catalog-service (:8081)

Gestiona el catálogo de productos:

- CRUD de productos (solo admin)
- Imágenes: upload a MinIO, URLs públicas firmadas
- Stock: lectura y actualización atómica
- Reseñas y ratings
- Favoritos por usuario
- Filtros: categoría, precio, rating, stock, búsqueda de texto, paginación

---

## order-service (:8082)

Gestiona el ciclo de vida de una compra:

- Carrito: agregar, eliminar, vaciar ítems
- Órdenes: creación, listado, detalle, cambio de estado
- Pagos: integración con MercadoPago SDK (sandbox / producción / mock)
- Webhook de MercadoPago: actualiza estado de orden al recibir notificación
- Cupones: validación, descuento, control de uso único por usuario
- Reportes admin: ventas, inventario, exportación CSV y PDF

**Detección de entorno MercadoPago:**

| `MERCADOPAGO_ENV` | Token | Comportamiento |
|---|---|---|
| `sandbox` | presente | Usa `SandboxInitPoint`, no cobra |
| `production` | presente | Usa `InitPoint`, cobra real |
| cualquiera | vacío/placeholder | Modo mock, sin llamadas a MP |

---

## notification-service (:8084)

Servicio de emails desacoplado:

- Se suscribe a canales Redis publicados por `order-service`
- Envía email de confirmación de orden **solo cuando MercadoPago aprueba el pago** (webhook `payment.updated` con `status=approved`), no en la creación de la orden
- Template HTML profesional con detalle de productos, totales y dirección de retiro
- Sin endpoints HTTP propios salvo `/health` y `/ready`

---

## Ejecución local

Desde la raíz del repositorio (no dentro de `Servicios/`):

```bash
# Desarrollo local con URLs correctas
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build

# Solo los servicios Go (sin reconstruir frontend)
docker compose up -d api-gateway catalog-service order-service notification-service
```

Verificación:

```bash
curl http://localhost:8080/health
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8084/health
```

---

## Health checks

Cada servicio expone:

- `GET /health` — responde `{"status":"ok"}` si el servicio está vivo
- `GET /ready` — verifica conectividad con PostgreSQL y Redis; responde `{"status":"ready"}` o `503`
