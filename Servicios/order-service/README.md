# Order Service

Microservicio para gestión de órdenes, carrito de compras y procesamiento de pagos.

## 🎯 Responsabilidades

- Gestión de carrito (Redis-based)
- Creación de órdenes con bloqueo de inventario
- Integración con Webpay para pagos
- Webhooks para confirmación de pago
- Histórico de órdenes por usuario

## 📡 API Endpoints

### Cart

```
GET    /api/v1/cart                      # Obtener carrito del usuario
POST   /api/v1/cart/items                # Agregar producto al carrito
DELETE /api/v1/cart/items/{product_id}   # Eliminar del carrito
```

### Orders

```
POST   /api/v1/orders                    # Crear orden desde carrito
GET    /api/v1/orders/{id}               # Detalles de orden
GET    /api/v1/orders/user/{user_id}    # Órdenes de un usuario
POST   /api/v1/orders/{id}/payment       # Iniciar pago (Webpay)
POST   /api/v1/webhooks/webpay           # Webhook de confirmación
```

### Health

```
GET    /health                           # Health check
GET    /ready                            # Readiness check
```

## 🚀 Inicio Rápido

```bash
# Build
docker build -t vasos/order-service:latest -f Dockerfile ../../

# Run
docker run -p 8082:8082 --env-file ../../.env vasos/order-service:latest
```

## 💳 Integración Webpay

El servicio genera un URL de pago con Webpay Plus:

```
POST /api/v1/orders/1/payment
{
  "payment_method": "webpay"
}

Response:
{
  "payment_url": "https://webpay.cl/pay?order=ORD-...",
  "status": "redirect_required"
}
```

El webhook `/api/v1/webhooks/webpay` recibe confirmaciones de pago y actualiza el estado.

## 🛒 Flujo de Compra

1. Cliente agrega productos al carrito (Redis, 24h TTL)
2. Cliente crea orden → genera `order_number`
3. Inventario se decrementa atómicamente (PostgreSQL)
4. Carrito se limpia automáticamente
5. Cliente inicia pago → redirige a Webpay
6. Webpay envía webhook → actualiza `payment_status`
7. Si aprobado → `status: CONFIRMED` y se crea `shipment`

## 🔧 Variables de Entorno

```env
PORT=8082
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres_dev_2026
DB_NAME=vasos_ecommerce
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026
WEBPAY_COMMERCE_CODE=597...
WEBPAY_API_KEY=...
LOG_LEVEL=info
```

---

**Puerto:** 8082  
**Última actualización:** 17 de febrero de 2026
