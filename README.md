# VentaVasosEcommerce

Plataforma e-commerce de venta de vasos con arquitectura de microservicios.

## Estado actual

- Arquitectura activa: frontend + API Gateway + microservicios Go.
- Servicios backend: catalog, order, notification.
- Infraestructura base: PostgreSQL, Redis, MinIO.
- Modulo de tracking/envios dedicado: removido del runtime actual.
- Scripts `.sh`: en pausa temporal por ahora.

## Estructura principal

- `Front/`: frontend Next.js.
- `Servicios/`: API Gateway y microservicios Go.
- `BD/`: recursos de base de datos.
- `docker-compose.yml`: orquestacion principal local.

## Ejecucion local

Requisitos:

- Docker
- Docker Compose plugin (`docker compose`)

Comandos:

```bash
docker compose build
docker compose up -d
```

## Endpoints de verificacion

- Frontend: `http://localhost:3000`
- API Gateway: `http://localhost:8080/health`
- Catalog Service: `http://localhost:8081/health`
- Order Service: `http://localhost:8082/health`
- Notification Service: `http://localhost:8084/health`

## Tools opcionales

```bash
docker compose --profile tools up -d
```

- PgAdmin: `http://localhost:5050`
- Redis Commander: `http://localhost:8085`

## Documentacion vigente

La documentacion oficial vigente del repositorio queda concentrada en:

- `README.md`
- `Servicios/README.md`