# 🛒 VentaVasosEcommerce - Plataforma Nacional de E-commerce

[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker)](https://www.docker.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis)](https://redis.io/)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js)](https://nextjs.org/)
[![Go](https://img.shields.io/badge/Go-1.21+-00ADD8?logo=go)](https://golang.org/)

Plataforma de e-commerce especializada en venta de vasos con capacidad de escalar a **millones de usuarios activos simultáneos** en Chile. Incluye **tracking GPS en tiempo real**, precios dinámicos, y gestión completa de logística inversa.

## 📋 Tabla de Contenidos

- [Características](#-características)
- [Stack Tecnológico](#-stack-tecnológico)
- [Inicio Rápido](#-inicio-rápido)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Base de Datos](#-base-de-datos)
- [Desarrollo](#-desarrollo)
- [Comandos Útiles](#-comandos-útiles)
- [Testing](#-testing)
- [Despliegue](#-despliegue)
- [Documentación](#-documentación)

## ✨ Características

- 🛍️ **Catálogo de Productos**: Búsqueda, filtros, precios dinámicos por región
- 🛒 **Carrito de Compras**: Con validación de stock en tiempo real
- 💳 **Pagos Integrados**: Webpay, webhooks, reconciliación automática
- 📦 **Tracking GPS**: Monitoreo en vivo del camión de entrega (actualización cada 30s)
- 🔄 **Devoluciones**: Logística inversa completa con inspección fotográfica
- 👥 **Multi-rol**: CUSTOMER, DRIVER, ADMIN, SUPPORT
- 📊 **Dynamic Pricing**: Ajuste automático por demanda/stock/región
- 🚀 **Altamente Escalable**: Microservicios + K8s + Redis Pub/Sub

## 🛠️ Stack Tecnológico

### Backend
- **Go 1.21+** - Microservicios de alto rendimiento
- **PostgreSQL 16** - Base de datos relacional con PostGIS
- **Redis 7** - Cache, sesiones, Pub/Sub
- **Prisma** - ORM type-safe

### Frontend
- **Next.js 14** - React con SSR/SSG
- **TypeScript** - Type safety
- **Tailwind CSS** - Estilos
- **Leaflet** - Mapas para tracking GPS

### DevOps
- **Docker & Docker Compose** - Contenedores
- **Kubernetes** - Orquestación (producción)
- **GitHub Actions** - CI/CD
- **Prometheus + Grafana** - Monitoreo

## 🚀 Inicio Rápido

> **¡Súper Simple!** Todo funciona con solo 2 comandos.

### Requisitos Previos
- **Docker Desktop** (incluye Docker Compose)
- Eso es todo! 🎉

### Iniciar Todo el Sistema

```bash
# Clonar el repositorio
git clone https://github.com/tu-usuario/VentaVasosEcommerce.git
cd VentaVasosEcommerce

# Construir e iniciar todo
docker compose build
docker compose up -d
```

**Eso es todo!** En 3-5 minutos tendrás:
- ✅ PostgreSQL corriendo y configurado
- ✅ Redis corriendo y configurado
- ✅ Base de datos inicializada con datos de prueba
- ✅ Frontend Next.js en http://localhost:3000
- ✅ 5 Microservicios Go corriendo

### Usuarios de Prueba

- **Admin**: admin@vasos.cl / admin123
- **Conductor**: driver@vasos.cl / admin123
- **Cliente**: cliente@example.com / admin123

### ✅ Verificar que todo funciona

Abre tu navegador:
- 🌐 **Frontend**: http://localhost:3000
- 🔌 **API Gateway**: http://localhost:8080/health
- 🗄️ **Catalog Service**: http://localhost:8081/health
- 🛒 **Order Service**: http://localhost:8082/health
- 📍 **Tracking Service**: http://localhost:8083/health
- 📧 **Notification Service**: http://localhost:8084/health

### 📖 Guía Completa

Para más detalles, comandos útiles y solución de problemas, ver [QUICKSTART.md](./QUICKSTART.md)

Herramientas opcionales (requiere `--profile tools`):
```bash
docker compose --profile tools up -d
```
- 📊 **PgAdmin**: http://localhost:5050 (admin@vasos.cl / admin123)
- 🔍 **Redis Commander**: http://localhost:8085

## 📁 Estructura del Proyecto

```
VentaVasosEcommerce/
├── BD/                           # Base de datos
│   ├── postgres/                 # PostgreSQL
│   │   ├── init/                 # Scripts SQL de inicialización
│   │   ├── config/               # Configuración PostgreSQL
│   │   └── data/                 # Datos persistentes (git ignored)
│   ├── redis/                    # Redis
│   │   ├── config/               # Configuración Redis
│   │   ├── init-redis.sh         # Script de inicialización
│   │   └── data/                 # Datos persistentes (git ignored)
│   ├── scripts/                  # Scripts de utilidad
│   │   ├── start-db.sh
│   │   ├── stop-db.sh
│   │   ├── reset-db.sh
│   │   ├── check-db.sh
│   │   └── backup-postgres.sh
│   ├── docker-compose.yml        # Compose local para BD
│   └── README.md
│
├── Front/                        # Frontend Next.js
│   ├── src/
│   │   ├── app/                  # App Router
│   │   │   ├── (auth)/          # Login, Register
│   │   │   ├── (shop)/          # Shop, Products
│   │   │   ├── (account)/       # Mi cuenta
│   │   │   └── api/             # API Routes
│   │   ├── components/           # Componentes React
│   │   ├── lib/                  # Utilidades
│   │   ├── hooks/                # Custom hooks
│   │   └── services/             # API services
│   ├── prisma/
│   │   └── schema.prisma
│   ├── Dockerfile
│   └── package.json
│
├── Backend-Go/                   # Backend Go (futuro)
│   ├── cmd/
│   │   └── server/
│   ├── internal/
│   │   ├── catalog/             # Catalog Service
│   │   ├── orders/              # Order Service
│   │   ├── tracking/            # Tracking Service
│   │   └── notifications/       # Notification Service
│   ├── pkg/                     # Shared packages
│   ├── Dockerfile
│   └── go.mod
│
├── Test/                         # Tests E2E
├── kubernetes/                   # Configs K8s (producción)
├── .github/workflows/            # CI/CD
├── docker-compose.yml            # Compose principal
├── .env.example                  # Template variables entorno
├── Makefile                      # Comandos rápidos
├── start.sh                      # Script inicio rápido
├── DOC.md                        # Documentación técnica completa
└── README.md                     # Este archivo
```

## 🗄️ Base de Datos

### Schemas PostgreSQL

La BD está organizada en **4 schemas** para mejor separación:

```sql
users.*        -- Usuarios, roles, autenticación
catalog.*      -- Productos, precios dinámicos
orders.*       -- Órdenes, items, pagos
logistics.*    -- Envíos, tracking GPS, devoluciones
```

### Tablas Principales

| Tabla | Schema | Descripción |
|-------|--------|-------------|
| `users` | users | Clientes, drivers, admins |
| `products` | catalog | Catálogo de vasos |
| `dynamic_prices` | catalog | Precios por región/demanda |
| `orders` | orders | Órdenes de compra |
| `order_items` | orders | Items de cada orden |
| `shipments` | logistics | Envíos y tracking |
| `shipment_updates` | logistics | Log histórico de GPS |
| `returns` | logistics | Devoluciones y reembolsos |

### Datos de Ejemplo

Al iniciar por primera vez, se cargan automáticamente:
- ✅ 3 usuarios (admin, driver, cliente)
- ✅ 16 productos diferentes
- ✅ 3 órdenes de ejemplo con tracking
- ✅ Precios dinámicos por región

**Credentials de prueba** (password: `password123`):
- `admin@vasos.cl` - ROL: ADMIN
- `driver@vasos.cl` - ROL: DRIVER  
- `cliente@example.com` - ROL: CUSTOMER

### Explorar la Base de Datos

```bash
# Via PgAdmin (interfaz web)
docker-compose --profile tools up -d
# Abre: http://localhost:5050

# Via CLI
make shell-postgres
# o
docker exec -it vasos-postgres psql -U postgres -d vasos_ecommerce

# Ver todas las tablas
\dt catalog.*
\dt orders.*
\dt logistics.*

# Query de ejemplo
SELECT * FROM catalog.products LIMIT 5;
```

## 💻 Desarrollo

### Desarrollo Frontend (sin Docker)

```bash
cd Front

# Instalar dependencias
pnpm install

# Asegurarse que BD esté corriendo
docker-compose up -d postgres redis

# Ejecutar migraciones Prisma
pnpm exec prisma migrate dev

# Modo desarrollo
pnpm run dev
```

### Desarrollo Backend Go (futuro)

```bash
cd Backend-Go

# Instalar dependencias
go mod download

# Ejecutar
go run cmd/server/main.go
```

### Variables de Entorno

Copia `.env.example` a `.env` y ajusta según necesites:

```bash
cp .env.example .env
```

Variables clave:
- `DATABASE_URL` - Conexión PostgreSQL
- `REDIS_URL` - Conexión Redis
- `JWT_SECRET` - Secret para tokens
- `NEXTAUTH_SECRET` - Secret para NextAuth
- `WEBPAY_SECRET` - Credenciales Webpay

## 📝 Comandos Útiles

### Con Make (Recomendado)

```bash
make help              # Ver todos los comandos disponibles
make start             # Iniciar servicios
make stop              # Detener servicios
make restart           # Reiniciar servicios
make logs              # Ver logs en tiempo real
make status            # Ver estado de servicios
make db-check          # Verificar estado BD
make db-backup         # Crear backup PostgreSQL
make db-migrate        # Ejecutar migraciones Prisma
make db-seed           # Cargar datos de ejemplo
make test              # Ejecutar tests
make clean             # Limpiar contenedores y volúmenes
make reset             # Resetear BD (¡CUIDADO!)
```

### Con Docker Compose

```bash
# Iniciar todos los servicios
docker-compose up -d

# Con herramientas (PgAdmin + Redis Commander)
docker-compose --profile tools up -d

# Ver logs
docker-compose logs -f
docker-compose logs -f postgres
docker-compose logs -f redis
docker-compose logs -f frontend

# Ver estado
docker-compose ps

# Detener
docker-compose down

# Detener y eliminar volúmenes (¡CUIDADO!)
docker-compose down -v

# Rebuild imágenes
docker-compose build
docker-compose up -d --build
```

### Con Scripts

```bash
# Iniciar BD
./BD/scripts/start-db.sh

# Detener BD
./BD/scripts/stop-db.sh

# Verificar estado
./BD/scripts/check-db.sh

# Backup PostgreSQL
./BD/scripts/backup-postgres.sh

# Restaurar backup
./BD/scripts/restore-postgres.sh ./BD/backups/postgres_backup_20260217_143000.sql.gz

# Resetear BD (¡CUIDADO!)
./BD/scripts/reset-db.sh

# Inicializar Redis con datos
./BD/redis/init-redis.sh
```

### Prisma

```bash
cd Front

# Generar cliente Prisma
pnpm exec prisma generate

# Crear migración
pnpm exec prisma migrate dev --name descripcion_cambio

# Aplicar migraciones (producción)
pnpm exec prisma migrate deploy

# Abrir Prisma Studio (interfaz visual)
pnpm exec prisma studio

# Reset BD (dev only)
pnpm exec prisma migrate reset
```

## 🧪 Testing

```bash
# Tests unitarios
cd Test
pnpm test

# Tests E2E
pnpm run test:e2e

# Con playwright UI
pnpm run test:e2e:ui

# Coverage
pnpm run test:coverage
```

## 🚢 Despliegue

### Producción con Docker

```bash
# Build imágenes de producción
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes (Escalable)

```bash
# Aplicar configs
kubectl apply -f kubernetes/

# Ver estado
kubectl get pods -n vasos-ecommerce

# Ver logs
kubectl logs -f deployment/frontend -n vasos-ecommerce
```

Ver más detalles en [DOC.md](./DOC.md) sección 10.

## 📚 Documentación Completa

- **[DOC.md](./DOC.md)** - Documentación técnica completa (300+ páginas)
  - Arquitectura de microservicios
  - Diseño de base de datos detallado
  - Estrategias de escalabilidad (17M usuarios)
  - Tracking GPS en tiempo real
  - Dynamic pricing
  - Devoluciones y logística inversa
  - Load testing y performance
  - CI/CD y DevOps
  - Seguridad y compliance
  
- **[BD/README.md](./BD/README.md)** - Documentación de bases de datos
- **[Front/README.md](./Front/README.md)** - Documentación del frontend
- **[Test/README.md](./Test/README.md)** - Documentación de tests

## 🔒 Seguridad

- ✅ **Passwords**: Bcrypt con salt cost 12
- ✅ **JWT**: Tokens con expiración (1h access, 7d refresh)
- ✅ **Rate Limiting**: Redis-based, 100 req/min por IP
- ✅ **SQL Injection**: Prisma ORM (parameterized queries)
- ✅ **XSS**: React auto-escape, CSP headers
- ✅ **CSRF**: httpOnly cookies, SameSite=Lax
- ✅ **CORS**: Dominios whitelisted
- ✅ **TLS**: Https en producción
- ✅ **Validation**: Zod schemas en ambos lados
- ✅ **Inventory Locking**: PostgreSQL advisory locks

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -am 'Añadir nueva funcionalidad'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👥 Equipo

- **Arquitectura**: Ver [DOC.md](./DOC.md)
- **Backend**: Go 1.21+
- **Frontend**: Next.js 14 + React + TypeScript
- **DevOps**: Docker + Kubernetes + GitHub Actions

## 🐛 Troubleshooting

### Docker no inicia
```bash
# Verificar Docker está corriendo
docker info

# Reiniciar Docker Desktop
# Windows/Mac: Reiniciar desde el icono
# Linux:
sudo systemctl restart docker
```

### PostgreSQL no conecta
```bash
# Ver logs
docker-compose logs postgres

# Verificar puerto
lsof -i :5432

# Reiniciar servicio
docker-compose restart postgres
```

### Redis no conecta
```bash
# Verificar conexión
docker exec vasos-redis redis-cli -a redis_dev_2026 ping

# Ver logs
docker-compose logs redis
```

### Frontend no carga
```bash
# Verificar logs
docker-compose logs frontend

# Rebuild sin caché
docker-compose build --no-cache frontend
docker-compose up -d frontend
```

### Limpiar todo y empezar de cero
```bash
# Detener y eliminar todo
docker-compose down -v

# Eliminar datos locales
rm -rf BD/postgres/data/* BD/redis/data/*

# Reiniciar
./start.sh
```

### Más ayuda
- Ver issues en GitHub
- Consultar [DOC.md](./DOC.md) sección 14 (FAQs)
- Contactar al equipo

---

**Última actualización**: 17 de febrero de 2026  
**Versión**: 1.0.0  
**Status**: En desarrollo activo 🚀

- **Producto**: nombre, precio, stock, descripción
- **Pedido**: usuario, total, estado, fecha
- **Resena**: producto, usuario, rating, contenido
- **Coupon**: código, tipo, valor, vigencia
- **Favorito**: usuario, producto
- **Referido**: usuario, código, descuento

---

## 🚀 Próximos Pasos

1. **Productos**: Crear/editar en admin
2. **Reseñas**: Sistema de ratings
3. **Coupons**: Códigos de descuento
4. **Wishlist**: Favoritos
5. **Referidos**: Programa de referidos
6. **Checkout**: Integración de pagos

---

## 📝 Comandos útiles

```bash
# Desarrollo
pnpm run dev

# Build
pnpm run build
pnpm start

# Base de datos
pnpm exec prisma migrate dev --name <nombre>
pnpm exec prisma studio
pnpm exec prisma generate

# Linting
pnpm run lint
```

---

## 🐛 Troubleshooting

### "Cannot find module" en Prisma
```bash
rm -rf node_modules .next
pnpm install
pnpm exec prisma generate
```

### PostgreSQL no conecta
```bash
docker-compose ps
docker-compose logs postgres
```

### Redis no conecta
```bash
docker-compose logs redis
redis-cli ping
```

---

## 📧 Contacto

Email: info@vasoscopiapo.cl

---

**Última actualización**: Febrero 2026
