# Servicios — Chakana Glass

Microservicios Go del backend de Chakana Glass.

## Servicios

| Servicio | Puerto | Responsabilidad |
|---|---|---|
| api-gateway | 8080 | Punto de entrada HTTP, autenticación JWT, enrutamiento a servicios internos |
| catalog-service | 8081 | Productos, stock, reseñas, favoritos, imágenes (MinIO) |
| order-service | 8082 | Carrito, órdenes, pagos MercadoPago, cupones, reportes |
| notification-service | 8084 | Envío de emails via Resend |

## Dependencias de infraestructura

| Servicio | Puerto | Uso |
|---|---|---|
| PostgreSQL 16 | 5432 | Base de datos principal |
| Redis 7 | 6379 | Caché y pub/sub entre servicios |
| MinIO | 9000 | Object storage para imágenes de productos |

## Módulo compartido

`shared/` contiene:
- Modelos de dominio (`models/models.go`): `Order`, `Coupon`, `CouponUsage`, `Shipment`, etc.
- Utilidades de logging y respuesta HTTP

Cada servicio lo referencia con `replace ../shared` en su `go.mod`.

## Ejecución

Desde la raíz del repositorio:

```bash
docker compose build
docker compose up -d
```

Verificación:

```bash
curl http://localhost:8080/health
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8084/health
```

## Health checks

Cada servicio expone:

- `GET /health` — estado del servicio
- `GET /ready` — readiness (conectividad con DB y Redis)

## Notas

- El api-gateway maneja autenticación JWT y delegación de roles; los servicios internos no validan tokens.
- El order-service detecta `MERCADOPAGO_ENV` para usar sandbox o producción; si el token está vacío activa modo mock sin llamadas reales.
- El notification-service se suscribe a eventos Redis publicados por otros servicios para enviar emails.
