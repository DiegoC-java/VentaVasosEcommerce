# 🗄️ Migraciones de Base de Datos

Este directorio contiene las migraciones SQL del proyecto.

## 📋 Migraciones Disponibles

### 003_add_favorites.sql
- Tabla `favorites` para wishlist de usuarios
- Relaciones con `users` y `products`

### 004_add_reviews.sql
- Tabla `product_reviews` para valoraciones
- Sistema de estrellas (1-5) + comentarios
- Constraint único por usuario/producto

### 005_add_coupons.sql
- Tabla `coupons` para códigos promocionales
- Tabla `coupon_usage` para tracking de uso
- Columnas en `orders` para descuentos

## 🚀 Aplicar Migraciones

### Con Prisma (Recomendado para desarrollo)

El script `BD/postgres/init/init-db.sh` aplica automáticamente el schema de Prisma que incluye todas las tablas.

```bash
# Aplicar schema completo con Prisma
docker compose up prisma-init

# O manualmente:
cd BD/postgres/init
pnpm exec prisma db push
pnpm exec prisma db seed
```

### Con PostgreSQL directo (Producción)

Si necesitas aplicar las migraciones SQL manualmente:

```bash
# Aplicar todas las migraciones
for file in BD/postgres/migrations/*.sql; do
  docker exec -i vasos-postgres psql -U postgres -d vasos_ecommerce < "$file"
done

# O una a una:
docker exec -i vasos-postgres psql -U postgres -d vasos_ecommerce < BD/postgres/migrations/003_add_favorites.sql
docker exec -i vasos-postgres psql -U postgres -d vasos_ecommerce < BD/postgres/migrations/004_add_reviews.sql
docker exec -i vasos-postgres psql -U postgres -d vasos_ecommerce < BD/postgres/migrations/005_add_coupons.sql
```

## ✅ Verificar Estado

```bash
# Conectarse a la BD
docker exec -it vasos-postgres psql -U postgres -d vasos_ecommerce

# Listar todas las tablas
\dt

# Ver estructura de una tabla
\d product_reviews
\d coupons
\d favorites

# Salir
\q
```

## 🔄 Sincronizar Schema Prisma

Si modificas las migraciones SQL, actualiza el `schema.prisma`:

```bash
cd BD/postgres/init

# Introspección de la BD (genera schema desde BD existente)
pnpm exec prisma db pull

# Comparar con schema.prisma actual y hacer merge manual
```

## 📝 Crear Nueva Migración

1. Crear archivo `BD/postgres/migrations/006_descripcion.sql`
2. Escribir el SQL:
```sql
-- Migration: 006_descripcion
-- Date: 2026-03-26

CREATE TABLE IF NOT EXISTS nueva_tabla (
  id SERIAL PRIMARY KEY,
  ...
);
```
3. Actualizar `BD/postgres/init/schema.prisma`
4. Aplicar migración (ver comandos arriba)

## 🐘 Estado Actual de la BD

### Tablas Core
- `users` - Usuarios y autenticación
- `products` - Catálogo de productos
- `orders` - Órdenes de compra
- `order_items` - Items de órdenes

### Tablas de Features
- `product_reviews` - Valoraciones (004)
- `favorites` - Wishlist (003)
- `coupons` - Códigos de descuento (005)
- `coupon_usage` - Tracking de uso de cupones (005)

### Tablas de Logística
- `shipments` - Envíos y tracking
- `shipment_updates` - Actualizaciones de posición GPS
- `returns` - Devoluciones

### Tablas de Pricing
- `dynamic_prices` - Precios dinámicos por región

---

**Nota**: Las migraciones se aplican automáticamente al iniciar `docker compose up -d` gracias al servicio `prisma-init`.
