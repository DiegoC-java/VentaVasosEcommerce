# Vasos Copiapó - E-commerce

Plataforma de venta de vasos moderna, segura y escalable.

## 🚀 Quick Start

### Requisitos
- Node.js 20+
- Docker & Docker Compose
- npm o yarn

### 1. Clonar el proyecto y instalar dependencias

```bash
cd Front
npm install
```

### 2. Configurar las variables de entorno

```bash
# .env.local está pre-configurado, pero puedes personalizarlo
cat .env.local
```

### 3. Iniciar servicios (PostgreSQL + Redis)

```bash
docker-compose up -d
```

Verifica que estén corriendo:
```bash
docker-compose ps
```

### 4. Crear la base de datos

```bash
npx prisma migrate dev --name init
```

Esto:
- Crea las tablas en PostgreSQL
- Genera el cliente de Prisma

Opcional: Explorar la BD con:
```bash
npx prisma studio
```

### 5. Ejecutar el servidor

```bash
npm run dev
```

Abre: **http://localhost:3000**

---

## 📋 Features Implementados

### Autenticación & Seguridad
✅ Register con validación email  
✅ Login con rate limiting (5 intentos/15min)  
✅ Bcrypt para hash de contraseñas  
✅ JWT para sesiones  
✅ Cookies httpOnly  
✅ CORS configurado  

### Página Principal
✅ Grid de productos con paginación  
✅ Filtros por categoría y precio  
✅ Ordenar por precio/nombre/fecha  
✅ Mostrar stock disponible  
✅ Rating de productos  

### Componentes
✅ Header con navegación  
✅ Footer  
✅ Formularios con validación Zod  
✅ Manejo de errores  

---

## 🏗️ Estructura del Proyecto

```
Front/
├── src/
│   ├── app/               # Rutas de Next.js
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── login/
│   │   ├── register/
│   │   ├── mi-cuenta/
│   │   └── api/
│   ├── components/        # Componentes React
│   │   ├── Header.tsx
│   │   └── Footer.tsx
│   ├── actions/           # Server Actions
│   │   └── auth.ts
│   ├── lib/              # Utilidades
│   │   ├── prisma.ts
│   │   ├── redis.ts
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   ├── rateLimit.ts
│   │   └── validations.ts
│   └── types/
├── prisma/
│   └── schema.prisma     # Modelo de datos
├── .env.local            # Variables de entorno
├── package.json
├── tsconfig.json
├── docker-compose.yml
└── next.config.js
```

---

## 🔒 Seguridad Implementada

1. **Password Hashing**: Bcrypt (10 rounds)
2. **Rate Limiting**: Redis + validación en server actions
3. **SQL Injection**: Prisma ORM protege automáticamente
4. **CSRF**: Cookies httpOnly + SameSite=Lax
5. **Validación de Inputs**: Zod en server actions
6. **JWT**: Tokens con expiración 7 días

---

## 📊 Base de Datos

### Modelos principales:
- **Usuario**: email, nombre, passwordHash, esAdmin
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
npm run dev

# Build
npm run build
npm start

# Base de datos
npx prisma migrate dev --name <nombre>
npx prisma studio
npx prisma generate

# Linting
npm run lint
```

---

## 🐛 Troubleshooting

### "Cannot find module" en Prisma
```bash
rm -rf node_modules .next
npm install
npx prisma generate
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
