# Notification Service 📧

Microservicio para envío de notificaciones (email, SMS, push).

## 🎯 Responsabilidades

- **Emails** via SendGrid / AWS SES
- **SMS** via Twilio
- **Push Notifications** via Firebase Cloud Messaging
- **Queue-based** con Redis para alta disponibilidad
- **Retry logic** para envíos fallidos
- **Templates** para notificaciones comunes

## 📡 API Endpoints

```
POST   /api/v1/notifications/email    # Enviar email
POST   /api/v1/notifications/sms      # Enviar SMS
POST   /api/v1/notifications/push     # Enviar push notification
GET    /health                        # Health check
GET    /ready                         # Readiness check
```

## 🚀 Inicio Rápido

```bash
# Build
docker build -t vasos/notification-service:latest -f Dockerfile ../../

# Run
docker run -p 8084:8084 --env-file ../../.env vasos/notification-service:latest
```

## 📨 Email Example

```bash
curl -X POST http://localhost:8084/api/v1/notifications/email \
  -H "Content-Type: application/json" \
  -d '{
    "to": "cliente@example.com",
    "subject": "Orden Confirmada",
    "body": "Tu orden #ORD-12345 ha sido confirmada."
  }'
```

## 📱 SMS Example

```bash
curl -X POST http://localhost:8084/api/v1/notifications/sms \
  -H "Content-Type: application/json" \
  -d '{
    "to": "+56912345678",
    "body": "Tu pedido está a 5 minutos de llegar!"
  }'
```

## 🔄 Queue System

El servicio usa Redis con colas priorizadas:
- `notifications:queue:high` - Alta prioridad (confirmaciones de pago)
- `notifications:queue` - Prioridad normal

El consumer procesa mensajes en background usando `BRPOP` bloqueante.

## 🎨 Notification Templates

```go
// Orden confirmada
NotifyOrderConfirmed(email, orderNumber, totalCLP)

// Despacho iniciado
NotifyShipmentDispatched(email, orderNumber, trackingURL)

// ETA actualizado
NotifyETAUpdated(email, orderNumber, newETA)

// Entrega completada
NotifyDeliveryCompleted(email, orderNumber)
```

## 🔧 Variables de Entorno

```env
PORT=8084
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026

# SendGrid
SENDGRID_API_KEY=SG.xxx...
FROM_EMAIL=noreply@ventavasos.cl
FROM_NAME=VentaVasos

# Twilio
TWILIO_ACCOUNT_SID=ACxxx...
TWILIO_AUTH_TOKEN=xxx...
TWILIO_FROM_PHONE=+56912345678

# Firebase (optional)
FCM_SERVER_KEY=xxx...

LOG_LEVEL=info
```

## 📊 Mock Mode

Si no hay credenciales configuradas, el servicio funciona en "mock mode" y solo registra logs sin enviar notificaciones reales. Útil para desarrollo.

## 📦 Dependencias

- `sendgrid/sendgrid-go` - Email via SendGrid
- `twilio/twilio-go` - SMS via Twilio
- `go-redis/v9` - Queue management

---

**Puerto:** 8084  
**Última actualización:** 17 de febrero de 2026
