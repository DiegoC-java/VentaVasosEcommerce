# Chakana Glass — Ecommerce

Plataforma e-commerce B2C para la venta de vasos. Arquitectura de microservicios con frontend Next.js, backend Go y despliegue en Docker.

**Dominio:** [chakanaglass.cl](https://chakanaglass.cl)

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript 5, Tailwind CSS |
| Backend | Go 1.21, gorilla/mux |
| Base de datos | PostgreSQL 16 |
| Caché / PubSub | Redis 7 |
| Object storage | MinIO (S3-compatible) |
| Reverse proxy | Nginx (HTTP/80 + HTTPS/443) |
| Certificados SSL | Let's Encrypt + Certbot |
| Pagos | MercadoPago SDK (sandbox / producción) |
| Email | Resend |
| Autenticación | NextAuth.js + JWT + Google OAuth 2.0 |
| Contenedores | Docker + Docker Compose |

---

## Estructura del repositorio

```
VentaVasosEcommerce/
├── Front/                      # Frontend Next.js
│   └── src/
│       ├── app/                # App Router de Next.js
│       │   ├── (auth)/         # login, register, recuperar-password, reset-password, verify-email
│       │   ├── (account)/      # mi-cuenta, favoritos (requiere sesión)
│       │   ├── (shop)/         # catálogo de productos
│       │   ├── (admin)/        # panel de administración (requiere rol ADMIN)
│       │   ├── productos/[id]/ # detalle de producto
│       │   ├── carrito/        # carrito de compras
│       │   ├── checkout/       # flujo de pago + success/failure/pending
│       │   ├── cupones/        # cupones públicos
│       │   ├── contacto/       # página de contacto
│       │   └── tracking/       # rastreo de pedidos
│       ├── components/         # Componentes reutilizables
│       ├── services/           # Clientes HTTP hacia la API
│       ├── lib/                # Utilidades (auth-client, etc.)
│       └── Diseño/             # CSS modular por sección
├── Servicios/                  # Microservicios Go
│   ├── api-gateway/            # Punto de entrada HTTP (:8080)
│   ├── catalog-service/        # Productos, stock, reseñas, favoritos (:8081)
│   ├── order-service/          # Carrito, órdenes, pagos, cupones (:8082)
│   ├── notification-service/   # Emails via Resend (:8084)
│   └── shared/                 # Modelos y utilidades compartidos (Go workspace)
├── BD/                         # Base de datos
│   ├── postgres/               # Migraciones SQL
│   ├── redis/                  # Configuración Redis
│   └── scripts/                # backup, restore, reset, check
├── Test/                       # Tests E2E con Playwright
├── nginx/                      # Reverse proxy + SSL
│   ├── nginx.conf              # Config con envsubst para SSL_DOMAIN
│   ├── entrypoint.sh           # Genera cert autofirmado si no hay Let's Encrypt
│   └── Dockerfile
├── docker-compose.yml          # Compose para producción
├── docker-compose.local.yml    # Override para desarrollo local
├── Makefile                    # Comandos rápidos
├── .env                        # Variables de entorno (no está en git)
└── .env.example                # Plantilla de variables
```

---

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores:

```bash
cp .env.example .env
```

| Variable | Descripción |
|---|---|
| `SSL_DOMAIN` | Dominio principal (ej: `chakanaglass.cl`) |
| `SSL_EMAIL` | Email para Let's Encrypt |
| `NEXTAUTH_URL` | URL pública del frontend |
| `NEXT_PUBLIC_API_URL` | URL pública de la API (baked en build) |
| `NEXTAUTH_SECRET` | Secreto NextAuth (mín. 32 chars) |
| `JWT_SECRET` | Secreto JWT (mín. 32 chars) |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret |
| `MERCADOPAGO_ACCESS_TOKEN` | Token de acceso MercadoPago |
| `MERCADOPAGO_PUBLIC_KEY` | Clave pública MercadoPago |
| `MERCADOPAGO_ENV` | `sandbox` o `production` |
| `RESEND_API_KEY` | API key de Resend |
| `RESEND_FROM_EMAIL` | Email remitente |
| `RESEND_FROM_NAME` | Nombre remitente |
| `POSTGRES_PASSWORD` | Contraseña PostgreSQL |
| `DATABASE_URL` | URL de conexión PostgreSQL |
| `REDIS_PASSWORD` | Contraseña Redis |
| `MINIO_ACCESS_KEY` | Clave de acceso MinIO |
| `MINIO_SECRET_KEY` | Clave secreta MinIO |
| `STORE_ADDRESS` | Dirección física de la tienda |
| `STORE_HOURS` | Horario de atención |
| `STORE_PHONE` | Teléfono de contacto |
| `STORE_LAT` / `STORE_LNG` | Coordenadas para el mapa de contacto |

> `NEXT_PUBLIC_*` se hornean en tiempo de build de Docker. Para desarrollo local usar `docker-compose.local.yml`.

---

## Ejecución local

**Requisitos:** Docker y Docker Compose plugin (`docker compose`).

```bash
# 1. Configurar variables
cp .env.example .env
# Editar .env con credenciales reales

# 2. Construir y levantar (con override local — bake correcto de NEXT_PUBLIC_*)
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build

# 3. Ver logs
docker compose logs -f
```

El override `docker-compose.local.yml` fuerza `NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1` en el build y desactiva Nginx (no es necesario en local).

**Verificar servicios:**

```bash
docker compose ps
curl http://localhost:8080/health   # API Gateway
curl http://localhost:8081/health   # Catalog Service
curl http://localhost:8082/health   # Order Service
curl http://localhost:8084/health   # Notification Service
```

**URLs locales:**

| Servicio | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8080 |
| MinIO console | http://localhost:9001 |

**Herramientas opcionales:**

```bash
docker compose --profile tools up -d
```

| Herramienta | URL |
|---|---|
| PgAdmin | http://localhost:5050 |
| Redis Commander | http://localhost:8085 |

**Comandos rápidos vía Makefile:**

```bash
make help          # Ver todos los comandos disponibles
make status        # Estado de contenedores y URLs
make logs          # Logs en tiempo real
make shell-postgres  # Shell psql
make shell-redis     # Shell redis-cli
make db-backup     # Backup de PostgreSQL
make reset         # Resetear BD (confirmación requerida)
```

---

## Despliegue en producción (Oracle Cloud / VPS)

### 1. Requisitos del servidor

- Ubuntu 22.04 LTS
- Puertos abiertos: TCP 22, 80, 443
- Docker + Docker Compose instalados

### 2. DNS

Crear registros A en el panel del registrador:

```
chakanaglass.cl     →  <IP del servidor>
www.chakanaglass.cl →  <IP del servidor>
```

### 3. Clonar y configurar

```bash
git clone <repo>
cd VentaVasosEcommerce
cp .env.example .env
# Editar .env con credenciales de producción
```

### 4. Construir y levantar

```bash
docker compose build
docker compose up -d
```

### 5. Certificado SSL (Let's Encrypt)

Una vez que el DNS apunte al servidor y Nginx esté corriendo:

```bash
docker compose --profile ssl up -d certbot
```

El certificado se renueva automáticamente cada 12 horas.

### 6. Google OAuth

En Google Cloud Console → Credenciales → URI de redirección autorizadas:

```
https://chakanaglass.cl/api/auth/callback/google
```

---

## Rutas del frontend

### Públicas

| Ruta | Descripción |
|---|---|
| `/` | Página de inicio |
| `/productos` | Catálogo con filtros, orden y paginación |
| `/productos/[id]` | Detalle de producto con galería y reseñas |
| `/cupones` | Cupones publicados por el admin + ingreso manual de código (se guarda en localStorage y se aplica automáticamente en checkout) |
| `/contacto` | Página de contacto con mapa |
| `/tracking` | Rastreo de pedidos por número de orden |
| `/login` | Login con email/contraseña o Google |
| `/register` | Registro de usuario |
| `/recuperar-password` | Solicitar reset de contraseña |
| `/reset-password` | Cambiar contraseña con token |
| `/verify-email` | Verificar email |

### Protegidas (requieren sesión)

| Ruta | Descripción |
|---|---|
| `/mi-cuenta` | Perfil del usuario y listado de órdenes |
| `/mi-cuenta/editar` | Editar nombre y teléfono |
| `/favoritos` | Lista de productos favoritos |
| `/carrito` | Carrito de compras |
| `/checkout` | Flujo: carrito → pago → confirmación (retiro en tienda) |
| `/checkout/success` | Pago aprobado |
| `/checkout/failure` | Pago rechazado |
| `/checkout/pending` | Pago pendiente |

### Panel de administración (requiere rol ADMIN)

| Ruta | Descripción |
|---|---|
| `/admin` | Dashboard con métricas generales |
| `/admin/productos` | Gestión de productos (crear, editar, stock) |
| `/admin/ordenes` | Gestión de órdenes y estados |
| `/admin/usuarios` | Gestión de usuarios y roles |
| `/admin/cupones` | Crear y publicar cupones |
| `/admin/reportes` | Reportes de ventas, CSV/PDF |
| `/admin/envios` | Gestión de retiros en tienda |

---

## API — Endpoints

Base URL local: `http://localhost:8080/api/v1`
Base URL producción: `https://chakanaglass.cl/api/v1`

### Autenticación (pública)

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/auth/login` | Login con email/contraseña |
| POST | `/auth/register` | Registro de usuario |
| POST | `/auth/google` | Login con Google OAuth |

### Autenticación (requiere JWT)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/auth/me` | Perfil del usuario autenticado |
| PUT | `/auth/profile` | Actualizar nombre y teléfono |

### Productos (pública)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/products` | Listar con filtros: `categoria`, `precioMin`, `precioMax`, `ordenar`, `busqueda`, `soloStock`, `minRating`, `pagina` |
| GET | `/products/{id}` | Detalle de producto |
| GET | `/products/{id}/price` | Precio en CLP |
| GET | `/products/{id}/reviews` | Reseñas del producto |
| POST | `/products/check-stock` | Verificar stock de varios productos |

### Carrito y órdenes (requiere JWT)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/cart` | Ver carrito |
| DELETE | `/cart` | Vaciar carrito |
| POST | `/cart/items` | Agregar ítem |
| DELETE | `/cart/items/{id}` | Eliminar ítem |
| GET | `/orders` | Listar órdenes del usuario |
| POST | `/orders` | Crear orden |
| GET | `/orders/{id}` | Detalle de orden |

### Pagos MercadoPago (requiere JWT)

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/payments/create` | Crear preferencia → retorna `checkout_url` |
| GET | `/payments/public-key` | Clave pública MP y entorno activo |
| POST | `/webhooks/mercadopago` | Webhook de notificaciones de pago (público) |

### Cupones

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/coupons` | Pública | Cupones marcados como públicos |
| POST | `/coupons/validate` | JWT | Validar código y calcular descuento |

### Favoritos (requiere JWT)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/favorites` | Listar productos favoritos |
| POST | `/favorites/{id}` | Agregar producto a favoritos |
| DELETE | `/favorites/{id}` | Quitar producto de favoritos |
| GET | `/favorites/{id}/check` | Verificar si un producto está en favoritos |

### Administración (requiere rol ADMIN)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/admin/orders` | Todas las órdenes con paginación |
| POST | `/admin/orders/manual` | Crear orden manual |
| PATCH | `/admin/orders/{id}/status` | Cambiar estado |
| PATCH | `/admin/orders/{id}/cancel` | Cancelar orden |
| GET | `/admin/users` | Listar usuarios |
| PATCH | `/admin/users/{id}/role` | Cambiar rol |
| GET | `/admin/reports/sales` | Reporte de ventas |
| GET | `/admin/reports/orders/csv` | Exportar órdenes CSV |
| GET | `/admin/reports/orders/pdf` | Exportar órdenes PDF |
| GET | `/admin/reports/inventory` | Reporte de inventario |
| GET/POST | `/admin/coupons` | Listar / crear cupones |
| DELETE | `/admin/coupons/{id}` | Eliminar cupón |
| PUT | `/admin/coupons/{id}/publish` | Publicar / ocultar cupón |
| POST | `/admin/products` | Crear producto |
| PUT | `/admin/products/{id}` | Editar producto |
| DELETE | `/admin/products/{id}` | Eliminar producto |
| PATCH | `/admin/products/{id}/stock` | Actualizar stock |

---

## MercadoPago

El backend detecta el entorno automáticamente según `MERCADOPAGO_ENV`:

- `sandbox` → usa `SandboxInitPoint` (checkout de pruebas, no cobra)
- `production` → usa `InitPoint` (checkout real)
- Token vacío o placeholder → modo mock (sin llamadas a MP)

**Flujo de pago:**

1. Frontend llama `POST /api/v1/payments/create` con `order_id`
2. Backend crea preferencia en MercadoPago → retorna `checkout_url`
3. Frontend redirige al usuario a `checkout_url`
4. MercadoPago redirige de vuelta a `/checkout/success`, `/checkout/failure` o `/checkout/pending`
5. MercadoPago envía webhook a `/api/v1/webhooks/mercadopago` con el resultado final

---

## Cupones

Los cupones tienen dos flags independientes:

- **`is_active`**: el código puede ser usado en checkout
- **`is_public`**: aparece en `/cupones` visible para todos

Por defecto al crear un cupón queda **privado** (`is_public=false`). Para publicarlo, usar el botón "Publicar" en `/admin/cupones`.

---

## Base de datos

Migraciones en `BD/postgres/migrations/`. Se ejecutan automáticamente al levantar Docker Compose vía el servicio `prisma-init`.

Las migraciones backward-compatible también corren al iniciar `order-service` como guard de compatibilidad.

Scripts de utilidad en `BD/scripts/`:
- `backup-postgres.sh` — crear backup
- `restore-postgres.sh` — restaurar backup
- `reset-db.sh` — borrar y recrear BD
- `check-db.sh` — verificar conectividad

---

## Nginx

Config en `nginx/nginx.conf` con variables sustituidas vía `envsubst`:

- **Puerto 80**: ACME challenge para Let's Encrypt + redirect a HTTPS
- **Puerto 443 (www)**: redirect a dominio apex
- **Puerto 443 (apex)**: proxy a frontend (`:3000`) y API Gateway (`:8080` bajo `/api/`)
- Headers de seguridad: HSTS, X-Content-Type-Options, X-Frame-Options

Si no existe certificado Let's Encrypt, el entrypoint genera uno autofirmado para que Nginx arranque igualmente.

En desarrollo local, Nginx se deshabilita automáticamente con `docker-compose.local.yml` (profile `production`).

---

## Salud y monitoreo

Cada servicio backend expone:

- `GET /health` — estado del servicio
- `GET /ready` — readiness (conectividad con DB y Redis)
