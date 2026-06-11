# Chakana Glass — Ecommerce

Plataforma e-commerce B2B/B2C para la venta de vasos a nivel empresarial. Arquitectura de microservicios con frontend Next.js, backend Go y despliegue en Docker.

**Dominio:** [chakanaglass.cl](https://chakanaglass.cl)

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 14, React 18, TypeScript 5, Tailwind CSS |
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
├── Front/              # Frontend Next.js
├── Servicios/          # Microservicios Go
│   ├── api-gateway/        # Punto de entrada HTTP (:8080)
│   ├── catalog-service/    # Productos, stock, reseñas (:8081)
│   ├── order-service/      # Carrito, órdenes, pagos, cupones (:8082)
│   ├── notification-service/ # Emails via Resend (:8084)
│   └── shared/             # Modelos y utilidades compartidos
├── BD/                 # Base de datos
│   ├── postgres/           # Migraciones SQL y configuración
│   └── redis/              # Configuración Redis
├── nginx/              # Reverse proxy + SSL
│   ├── nginx.conf          # Configuración con envsubst
│   ├── entrypoint.sh       # Genera cert autofirmado si no hay Let's Encrypt
│   └── Dockerfile
├── docker-compose.yml
├── .env                # Variables de entorno (no está en git)
└── .env.example        # Plantilla de variables
```

---

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores:

```bash
cp .env.example .env
```

Variables obligatorias para producción:

| Variable | Descripción |
|---|---|
| `SSL_DOMAIN` | Dominio principal (ej: `chakanaglass.cl`) |
| `SSL_EMAIL` | Email para Let's Encrypt |
| `NEXTAUTH_URL` | URL pública del frontend |
| `NEXT_PUBLIC_API_URL` | URL pública de la API |
| `NEXTAUTH_SECRET` | Secreto NextAuth (min 32 chars) |
| `JWT_SECRET` | Secreto JWT (min 32 chars) |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret |
| `MERCADOPAGO_ACCESS_TOKEN` | Token de acceso MercadoPago |
| `MERCADOPAGO_PUBLIC_KEY` | Clave pública MercadoPago |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secreto webhook MercadoPago |
| `MERCADOPAGO_ENV` | `sandbox` o `production` |
| `RESEND_API_KEY` | API key de Resend para emails |
| `POSTGRES_PASSWORD` | Contraseña PostgreSQL |
| `REDIS_PASSWORD` | Contraseña Redis |

---

## Ejecución local

**Requisitos:** Docker y Docker Compose plugin (`docker compose`).

```bash
# 1. Clonar y configurar variables
cp .env.example .env
# Editar .env con credenciales reales

# 2. Construir imágenes
docker compose build

# 3. Levantar todos los servicios
docker compose up -d

# 4. Ver logs
docker compose logs -f
```

**Verificar que todo está corriendo:**

```bash
docker compose ps
curl http://localhost:8080/health   # API Gateway
curl http://localhost:8081/health   # Catalog Service
curl http://localhost:8082/health   # Order Service
curl http://localhost:8084/health   # Notification Service
```

**URLs de acceso local:**

| Servicio | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8080 |
| MinIO console | http://localhost:9001 |

---

## Herramientas de desarrollo (opcionales)

```bash
docker compose --profile tools up -d
```

| Herramienta | URL |
|---|---|
| PgAdmin | http://localhost:5050 |
| Redis Commander | http://localhost:8085 |

---

## Despliegue en producción (Oracle Cloud)

### 1. Requisitos del servidor

- VM Ubuntu 22.04 LTS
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

### 5. Obtener certificado SSL (Let's Encrypt)

Una vez que el DNS apunte al servidor y Nginx esté corriendo:

```bash
docker compose --profile ssl up -d certbot
```

El certificado se renueva automáticamente cada 12 horas.

### 6. Actualizar Google OAuth

En Google Cloud Console agregar URI de redirección:

```
https://chakanaglass.cl/api/auth/callback/google
```

---

## API — Resumen de endpoints

Base URL: `https://chakanaglass.cl/api/v1`

### Autenticación (pública)

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/auth/login` | Login con email/contraseña |
| POST | `/auth/register` | Registro de usuario |
| POST | `/auth/google` | Login con Google OAuth |

### Autenticación (protegida — requiere JWT)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/auth/me` | Perfil del usuario autenticado |
| PUT | `/auth/profile` | Actualizar perfil |

### Productos (pública)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/products` | Listar productos (filtros, paginación) |
| GET | `/products/{id}` | Detalle de producto |
| GET | `/products/{id}/price` | Precio de producto |
| GET | `/products/{id}/reviews` | Reseñas del producto |
| POST | `/products/check-stock` | Verificar stock de varios productos |

### Carrito y órdenes (protegida)

| Método | Endpoint | Descripción |
|---|---|---|
| GET/DELETE | `/cart` | Ver / vaciar carrito |
| POST | `/cart/items` | Agregar ítem al carrito |
| DELETE | `/cart/items/{id}` | Eliminar ítem del carrito |
| GET/POST | `/orders` | Listar órdenes / crear orden |
| GET | `/orders/{id}` | Detalle de orden |

### Pagos MercadoPago (protegida)

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/payments/create` | Crear preferencia de pago → retorna `checkout_url` |
| GET | `/payments/public-key` | Clave pública MP y entorno |
| POST | `/webhooks/mercadopago` | Webhook de notificaciones de pago |

### Cupones

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/coupons` | Pública | Cupones publicados por el admin |
| POST | `/coupons/validate` | Protegida | Validar código y calcular descuento |

### Favoritos (protegida)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/favorites` | Listar favoritos |
| POST | `/favorites/{id}` | Agregar a favoritos |
| DELETE | `/favorites/{id}` | Quitar de favoritos |
| GET | `/favorites/{id}/check` | Verificar si está en favoritos |

### Administración (requiere rol ADMIN)

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/admin/orders` | Todas las órdenes con paginación |
| POST | `/admin/orders/manual` | Crear orden manual |
| PATCH | `/admin/orders/{id}/status` | Cambiar estado de orden |
| PATCH | `/admin/orders/{id}/cancel` | Cancelar orden |
| GET | `/admin/users` | Listar usuarios |
| PATCH | `/admin/users/{id}/role` | Cambiar rol de usuario |
| GET | `/admin/reports/sales` | Reporte de ventas |
| GET | `/admin/reports/orders/csv` | Exportar órdenes CSV |
| GET | `/admin/reports/orders/pdf` | Exportar órdenes PDF |
| GET | `/admin/reports/inventory` | Reporte de inventario |
| GET/POST/DELETE | `/admin/coupons` | Gestionar cupones |
| DELETE | `/admin/coupons/{id}` | Eliminar cupón |
| PUT | `/admin/coupons/{id}/publish` | Publicar / ocultar cupón |
| POST | `/admin/products` | Crear producto |
| PUT/DELETE | `/admin/products/{id}` | Editar / eliminar producto |
| PATCH | `/admin/products/{id}/stock` | Actualizar stock |

---

## MercadoPago

El backend detecta automáticamente el entorno:

- Si `MERCADOPAGO_ENV=sandbox` → usa `SandboxInitPoint` (checkout de pruebas)
- Si `MERCADOPAGO_ENV=production` → usa `InitPoint` (checkout real)
- Si el token está vacío o es placeholder → modo mock (sin llamadas reales a MP)

Flujo de pago:

1. Frontend llama `POST /api/v1/payments/create` con `order_id`
2. Backend crea preferencia en MercadoPago y retorna `checkout_url`
3. Frontend redirige al usuario a `checkout_url`
4. MercadoPago redirige de vuelta a `/checkout/success`, `/checkout/failure`, o `/checkout/pending`
5. MercadoPago envía webhook a `/api/v1/webhooks/mercadopago` con el resultado

---

## Cupones

Los cupones tienen dos estados independientes:

- **Activo (`is_active`)**: el código puede ser usado en checkout
- **Público (`is_public`)**: aparece en la página `/cupones` visible para todos

Al crear un cupón desde el panel admin, queda **privado por defecto**. El admin lo distribuye compartiendo el código directamente. Para mostrarlo en la página pública, usa el botón "Publicar" en el panel de administración.

---

## Panel de administración

Acceso: `/admin` (requiere cuenta con rol ADMIN)

| Sección | Ruta |
|---|---|
| Dashboard | `/admin` |
| Productos | `/admin/productos` |
| Órdenes | `/admin/pedidos` |
| Usuarios | `/admin/usuarios` |
| Cupones | `/admin/cupones` |
| Reportes | `/admin/reportes` |

---

## Base de datos

Migraciones en `BD/postgres/migrations/`. Se ejecutan automáticamente via el servicio `prisma-init` al levantar Docker Compose.

Las migraciones backward-compatible (como agregar columnas) también se ejecutan al inicio del servicio `order-service` como guard de compatibilidad.

---

## Nginx

Configuración en `nginx/nginx.conf` con variables sustituidas al inicio del contenedor via `envsubst`:

- **Puerto 80**: ACME challenge para Let's Encrypt + redirect a HTTPS
- **Puerto 443 (www)**: redirect a dominio apex
- **Puerto 443 (apex)**: proxy → frontend (`:3000`) y API Gateway (`:8080` en `/api/`)
- Headers de seguridad: HSTS, X-Content-Type-Options, X-Frame-Options

Si no existe certificado Let's Encrypt, el entrypoint genera uno autofirmado para que Nginx arranque igualmente.

---

## Salud y monitoreo

Cada servicio backend expone:

- `GET /health` — estado del servicio
- `GET /ready` — readiness (conectividad con DB/Redis)
