# Estado Actual del Sistema (Runtime)

Fecha: 2026-03-26

## Servicios Docker esperados

| Servicio | Puerto | Estado esperado |
|---|---:|---|
| api-gateway | 8080 | healthy |
| catalog-service | 8081 | healthy |
| order-service | 8082 | healthy |
| notification-service | 8084 | healthy |
| frontend | 3000 | running |
| postgres | 5432 | healthy |
| redis | 6379 | healthy |
| minio | 9000/9001 | healthy |

## Verificacion rapida

```bash
docker compose ps
curl http://localhost:8080/health
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8084/health
```

## Estado de negocio

- Flujo ecommerce operativo: catalogo -> carrito -> orden -> pago.
- Admin operativo: productos, imagenes y cupones.
- Modulo de envios/tracking descontinuado y removido del runtime.
