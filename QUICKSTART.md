# 🚀 Quick Start - VentaVasosEcommerce

## Inicio Rápido

Todo el proyecto funciona con solo 2 comandos:

```bash
docker compose build
docker compose up -d
```

¡Eso es todo! 🎉

## 📋 Verificación Pre-Build (Recomendado)

Antes de hacer el build, verifica que todo está correcto:

```bash
./pre-build-check.sh
```

Deberías ver:
```
✅ Todas las verificaciones pasaron!
🚀 Listo para ejecutar: docker compose build && docker compose up -d
```

## ¿Qué sucede automáticamente?

### Durante el Build:
1. **Frontend Next.js**:
   - Copia el schema de Prisma desde `BD/postgres/init/schema.prisma`
   - Genera Prisma Client con los tipos correctos
   - Compila Next.js en modo producción

2. **Microservicios Go**:
   - Compilan binarios optimizados
   - Se empaquetan en imágenes Alpine ligeras

### Durante el Startup:
1. **PostgreSQL** se inicia (puerto 5432)
2. **Redis** se inicia (puerto 6379)
3. **prisma-init** ejecuta:
   - `prisma db push` → Crea el esquema de BD
   - `prisma db seed` → Inserta datos de prueba
4. **Frontend** inicia en http://localhost:3000
5. **Microservicios Go** inician en puertos 8080-8084

## 🎯 URLs Importantes

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:8080
- **Catalog Service**: http://localhost:8081/health
- **Order Service**: http://localhost:8082/health
- **Tracking Service**: http://localhost:8083/health
- **Notification Service**: http://localhost:8084/health

## 👥 Usuarios de Prueba

La base de datos se puebla automáticamente con:

| Email | Password | Rol |
|-------|----------|-----|
| admin@vasos.cl | admin123 | Admin |
| driver@vasos.cl | admin123 | Conductor|
| driver2@vasos.cl | admin123 | Conductor |
| cliente@example.com | admin123 | Cliente |
| cliente2@example.com | admin123 | Cliente |

## 📦 Datos de Ejemplo

Se crean automáticamente:
- ✅ **8 productos** (diferentes tipos de vasos)
- ✅ **2 órdenes** de ejemplo
- ✅ **2 envíos** con tracking GPS

## 🛠️ Comandos Útiles

### Ver logs
```bash
# Todos los servicios
docker compose logs -f

# Solo el frontend
docker compose logs -f frontend

# Solo un microservicio
docker compose logs -f api-gateway
docker compose logs -f catalog-service
```

### Estado de servicios
```bash
docker compose ps
```

### Detener todo
```bash
docker compose down
```

### Resetear completamente (incluye BD)
```bash
docker compose down -v
docker compose build
docker compose up -d
```

### Reconstruir solo el frontend
```bash
docker compose build frontend
docker compose up -d frontend
```

### Acceder a un contenedor
```bash
# Frontend
docker compose exec frontend sh

# PostgreSQL
docker compose exec postgres psql -U postgres -d vasos_ecommerce

# Ver tablas en PostgreSQL
docker compose exec postgres psql -U postgres -d vasos_ecommerce -c "\dt"
```

## 🔍 Verificar que Todo Funciona

### 1. Verificar servicios HTTP
```bash
curl http://localhost:3000          # Frontend
curl http://localhost:8080/health   # API Gateway
curl http://localhost:8081/health   # Catalog
curl http://localhost:8082/health   # Order
curl http://localhost:8083/health   # Tracking
curl http://localhost:8084/health   # Notification
```

### 2. Verificar base de datos
```bash
docker compose exec postgres psql -U postgres -d vasos_ecommerce -c "SELECT COUNT(*) FROM users;"
docker compose exec postgres psql -U postgres -d vasos_ecommerce -c "SELECT COUNT(*) FROM products;"
```

### 3. Verificar Redis
```bash
docker compose exec redis redis-cli -a redis_dev_2026 PING
```

## 🎨 Herramientas de Desarrollo (Opcionales)

Para usar PgAdmin y Redis Commander:

```bash
docker compose --profile tools up -d
```

Luego accede a:
- **PgAdmin**: http://localhost:5050
  - Email: admin@vasos.cl
  - Password: admin123
- **Redis Commander**: http://localhost:8085

## ⚠️ Solución de Problemas

### Error: "port already in use"
```bash
# Ver qué proceso usa el puerto
lsof -i :3000

# O cambiar el puerto en docker-compose.yml
ports:
  - "3001:3000"  # Usar puerto 3001 externamente
```

### El frontend no compila
```bash
# Ver logs detallados
docker compose logs frontend

# Reconstruir desde cero
docker compose down -v
docker compose build --no-cache frontend
docker compose up -d
```

### La base de datos no se inicializa
```bash
# Ver logs de prisma-init
docker compose logs prisma-init

# Ver logs de PostgreSQL
docker compose logs postgres

# Reintentar inicialización
docker compose up prisma-init
```

### Los microservicios no conectan
```bash
# Verificar que PostgreSQL y Redis están healthy
docker compose ps

# Si no están healthy, dar más tiempo
docker compose restart postgres redis
sleep 30
docker compose restart frontend api-gateway catalog-service
```

## 📚 Documentación Adicional

- [CORRECCIONES.md](./CORRECCIONES.md) - Cambios y correcciones implementadas
- [SETUP_CHANGES.md](./SETUP_CHANGES.md) - Detalles técnicos del setup
- [README.md](./README.md) - Documentación general del proyecto
- [DOC.md](./DOC.md) - Arquitectura y diseño

## 🎓 Arquitectura de la Solución

```
┌─────────────────────────────────────────┐
│           docker compose                │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────┐     ┌─────────┐         │
│  │PostgreSQL│────▶│ Redis   │         │
│  │  :5432   │     │  :6379  │         │
│  └────┬─────┘     └────┬────┘         │
│       │                │               │
│       │   ┌────────────┴────────┐     │
│       │   │                     │     │
│  ┌────▼───▼──┐    ┌────────────▼───┐ │
│  │ prisma-   │    │    Frontend     │ │
│  │   init    │    │    Next.js      │ │
│  │(run once) │    │     :3000       │ │
│  └───────────┘    └─────────────────┘ │
│                                        │
│  ┌────────────────────────────────┐   │
│  │   Microservicios Go            │   │
│  ├────────────────────────────────┤   │
│  │  • API Gateway      :8080      │   │
│  │  • Catalog Service  :8081      │   │
│  │  • Order Service    :8082      │   │
│  │  • Tracking Service :8083      │   │
│  │  • Notification     :8084      │   │
│  └────────────────────────────────┘   │
│                                        │
└────────────────────────────────────────┘
```

## ✨ Siguiente Paso

```bash
docker compose build
docker compose up -d
```

Espera 2-3 minutos en el primer inicio mientras todo se construye e inicializa.

Luego abre http://localhost:3000 y ¡disfruta! 🎉
