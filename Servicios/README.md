# Servicios - VentaVasosEcommerce

Resumen operativo de los microservicios Go del proyecto.

## Componentes

- API Gateway (`:8080`)
- Catalog Service (`:8081`)
- Order Service (`:8082`)
- Notification Service (`:8084`)

Dependencias:

- PostgreSQL (`:5432`)
- Redis (`:6379`)
- MinIO (`:9000`, consola `:9001`)

## Flujo general

1. Frontend consume API Gateway.
2. API Gateway enruta a servicios internos.
3. Catalog gestiona productos y stock.
4. Order gestiona carrito, ordenes y pagos.
5. Notification gestiona envios de notificaciones.

## Health checks

Cada servicio expone:

- `GET /health`
- `GET /ready`

## Ejecucion local recomendada

Desde la raiz:

```bash
docker compose build
docker compose up -d
```

Verificacion:

```bash
docker compose ps
curl http://localhost:8080/health
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8084/health
```

## Notas de estado

- El modulo de tracking/envios dedicado no forma parte del runtime actual.
- Los scripts `.sh` quedan en pausa temporal y no son la fuente de verdad operativa en este estado.