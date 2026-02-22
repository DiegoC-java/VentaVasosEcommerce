# 🚀 Quick Start - VentaVasosEcommerce

## Inicio Rápido

Todo el proyecto ahora funciona con solo 2 comandos:

```bash
docker compose build
docker compose up -d
```

Eso es todo! 🎉

## ¿Qué sucede automáticamente?

1. **PostgreSQL** se inicia y configura
2. **Redis** se inicia y configura  
3. **Base de datos** se inicializa automáticamente (esquema + datos de prueba)
4. **Frontend Next.js** se construye e inicia en http://localhost:3000
5. **Backend Go Services** se construyen e inician:
   - API Gateway: http://localhost:8080
   - Catalog Service: http://localhost:8081
   - Order Service: http://localhost:8082
   - Tracking Service: http://localhost:8083
   - Notification Service: http://localhost:8084

## Usuarios de Prueba

La base de datos se puebla automáticamente con:

- **Admin**: admin@vasos.cl / admin123
- **Conductor**: driver@vasos.cl / admin123  
- **Cliente**: cliente@example.com / admin123

## Comandos Útiles

```bash
# Ver logs de todos los servicios
docker compose logs -f

# Ver logs de un servicio específico
docker compose logs -f frontend
docker compose logs -f api-gateway

# Detener todos los servicios
docker compose down

# Detener y eliminar volúmenes (resetear BD)
docker compose down -v

# Reconstruir un servicio específico
docker compose build frontend
docker compose up -d frontend

# Ver estado de los servicios
docker compose ps

# Acceder a un contenedor
docker compose exec frontend sh
docker compose exec postgres psql -U postgres -d vasos_ecommerce
```

## Herramientas de Desarrollo (Opcionales)

Para usar PgAdmin y Redis Commander:

```bash
docker compose --profile tools up -d
```

- **PgAdmin**: http://localhost:5050 (admin@vasos.cl / admin123)
- **Redis Commander**: http://localhost:8085

## Verificar que todo funciona

```bash
# Verificar que el frontend responde
curl http://localhost:3000

# Verificar el API Gateway
curl http://localhost:8080/health

# Verificar los microservicios
curl http://localhost:8081/health  # Catalog
curl http://localhost:8082/health  # Order
curl http://localhost:8083/health  # Tracking
curl http://localhost:8084/health  # Notification
```

## Estructura del Proyecto

```
VentaVasosEcommerce/
├── Front/              # Next.js Frontend (Puerto 3000)
│   └── prisma/         # Esquema DB y Seeds
├── Servicios/          # Microservicios Go
│   ├── api-gateway/    # Puerto 8080
│   ├── catalog-service/    # Puerto 8081
│   ├── order-service/      # Puerto 8082
│   ├── tracking-service/   # Puerto 8083
│   └── notification-service/ # Puerto 8084
├── BD/                 # Configuración de bases de datos
│   ├── postgres/
│   └── redis/
└── docker-compose.yml  # Orquestación completa
```

## Solución de Problemas

### Los servicios no inician

```bash
# Ver logs para identificar el problema
docker compose logs

# Reconstruir todo desde cero
docker compose down -v
docker compose build --no-cache
docker compose up -d
```

### Base de datos no se inicializa

El frontend maneja la inicialización automáticamente. Si hay problemas:

```bash
# Ver logs del frontend
docker compose logs frontend

# Reiniciar solo el frontend
docker compose restart frontend
```

### Puertos ya en uso

Si algún puerto está ocupado, edita `docker-compose.yml` y cambia los puertos externos:

```yaml
ports:
  - "3001:3000"  # Cambia 3000 por 3001
```

## Desarrollo

Para desarrollo local sin Docker:

```bash
# Frontend
cd Front
pnpm install
pnpm run dev

# Microservicios Go
cd Servicios/api-gateway
go run cmd/server/main.go
```

## Próximos Pasos

1. Accede a http://localhost:3000
2. Inicia sesión con las credenciales de prueba
3. Explora el catálogo de productos
4. Realiza un pedido de prueba
5. Revisa el tracking en tiempo real

¡Listo para desarrollar! 🎊
