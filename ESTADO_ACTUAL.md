# Estado Actual del Sistema

Ultima actualizacion: 2026-03-26

## Servicios activos

- api-gateway (8080)
- catalog-service (8081)
- order-service (8082)
- notification-service (8084)
- frontend (3000)
- postgres (5432)
- redis (6379)
- minio (9000/9001)

## Estado funcional

- Autenticacion tradicional + Google OAuth operativa.
- Sesion tipo browser-session (sin persistencia al cerrar navegador).
- Admin de productos con subida multiple de imagenes a MinIO.
- Edicion de productos con limpieza de imagenes eliminadas en MinIO.
- Borrado de productos implementado end-to-end.
- Panel admin sin modulo de envios.

## Cambios recientes

- Eliminado el modulo de tracking del runtime y compose.
- Eliminadas rutas de envios del api-gateway.
- Eliminadas referencias del modulo de tracking en configuracion principal.

## Integraciones

- Mercado Pago: implementado en modo local/sandbox segun variables.
- Resend/Vonage/Twilio: disponibles segun configuracion de entorno.

## Nota

Documentacion historica extensa puede contener referencias antiguas de roadmap. Este archivo refleja el estado operativo actual.
