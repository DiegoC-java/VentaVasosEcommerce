# Actualización en Espera — VentaVasosEcommerce
> Última sesión: 2026-06-15 · Estado: al día ✓

---

## Usuarios ADMIN en la DB

| email | password | id |
|---|---|---|
| `admin@vasos.cl` | `admindiegokwk14@` | 1 |
| `admin@chakanaglass.cl` | `admindiegokwk14@` | 9 |

---

## Fixes completados en sesiones 2026-06-14 / 2026-06-15

### ✅ 1. Double logout (Google OAuth requería 2 clics)
**Archivo:** `Front/src/app/api/logout/route.ts`  
**Fix:** Reescrito para eliminar directamente todas las cookies de sesión (NextAuth + JWT) sin redirigir al confirmation page de NextAuth.  
**Pendiente:** Rebuild del frontend para que el contenedor use el código nuevo:
```bash
docker compose up -d --build frontend
```

### ✅ 2. Resend / forgot-password emails
**Estado:** Confirmado funcionando. Los emails se envían correctamente (email_id en logs de notification-service). Si no llegan a la bandeja, revisar spam o verificar dominio en Resend Dashboard para envíos a emails externos.

### ✅ 3. Columna `is_public` faltante en tabla `coupons`
**Síntoma:** `GET /api/v1/coupons` → 500 / `POST /admin/coupons` → error de columna inexistente.  
**Causa raíz:** El schema de Prisma (`BD/postgres/init/schema.prisma`) no tenía el campo `isPublic`, así que `prisma db push` creaba la tabla sin esa columna en cada init.  
**Fix permanente aplicado:** Agregado `isPublic Boolean @default(false) @map("is_public")` al modelo `Coupon` en schema.prisma. También aplicado `ALTER TABLE` al DB en vivo.  
**Verificado:** crear, listar y eliminar coupons como admin → todos 200 ✓

### ✅ 4. CredentialsProvider de NextAuth con URL incorrecta
**Archivo:** `Front/src/lib/auth.ts` línea 42  
**Fix:** Corregida URL de `/users/login` (404) → `/auth/login`.  
**Nota:** El login del formulario funcionaba igual porque usa Server Actions directamente (`Front/src/actions/auth.ts`), pero NextAuth session fallaba para el flujo credential.

---

## Flujo de autenticación actual (credential login)

1. Form submit → Server Action `login()` en `Front/src/actions/auth.ts:100`
2. `POST http://api-gateway:8080/api/v1/auth/login`
3. Backend devuelve JWT → se guarda en cookie `auth_token` con `httpOnly: false`
4. `getAuthToken()` en `auth-client.ts:17` lee `document.cookie` → encuentra `auth_token`
5. `ApiClient.request()` agrega `Authorization: Bearer <token>` en todas las llamadas API

---

## Arquitectura de DB — puntos clave

- **Init:** Prisma `db push` desde `BD/postgres/init/schema.prisma` (NO los archivos `.sql` de migrations/)
- **Seed:** `BD/postgres/init/seed.ts` — crea usuarios, productos y cupones de ejemplo
- **Schema guard Go:** `ensureCouponSchema` en order-service añade columnas faltantes al iniciar, pero depende de que el binario esté compilado con esa versión del código
- **Regla:** Cualquier columna nueva debe agregarse al schema.prisma, no solo al código Go

---

## Pendientes

### 1. Rebuild del frontend (doble logout)
```bash
docker compose up -d --build frontend
```

### 2. MERCADOPAGO_WEBHOOK_SECRET vacío en .env
Genera warnings al iniciar. Agregar al `.env`:
```
MERCADOPAGO_WEBHOOK_SECRET=<valor>
```

### 3. Verificar dominio en Resend
Para que emails lleguen a clientes (no solo al dueño de la cuenta), configurar SPF/DKIM para `chakanaglass.cl` en Resend Dashboard → Domains.

---

## Estado de los contenedores (al cierre de sesión)
```
vasos-postgres            UP (healthy) — puerto 5433
vasos-redis               UP (healthy)
vasos-api-gateway         UP (healthy)
vasos-order-service       UP
vasos-catalog-service     UP
vasos-notification-service UP
vasos-frontend            UP
vasos-minio               UP (healthy)
vasos-nginx               UP
```
