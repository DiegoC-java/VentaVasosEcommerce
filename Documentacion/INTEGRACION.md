# Integracion Completa: BD -> Servicios -> Frontend

Documentacion actualizada del stack VentaVasos.

## Arquitectura

- Frontend (3000)
- API Gateway (8080)
- Catalog Service (8081)
- Order Service (8082)
- Notification Service (8084)
- PostgreSQL (5432)
- Redis (6379)
- MinIO (9000/9001)

## Flujo principal

1. Frontend consume la API via gateway.
2. Gateway valida JWT y aplica rate limiting.
3. Gateway enruta productos a catalog-service.
4. Gateway enruta carrito y ordenes a order-service.
5. Notification-service procesa notificaciones.

## Endpoints de verificacion

```bash
curl http://localhost:8080/health
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8084/health
```

## Variables de entorno clave

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=dev-secret-change-in-production-min-32-chars-long
JWT_SECRET=jwt-secret-change-in-production-min-32-chars
```

## Comando rapido

```bash
docker compose up -d --build
./verify-integration.sh
```

## Estado

Integracion operativa sin modulo de tracking dedicado.
