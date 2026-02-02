# Documentación Técnica: Plataforma E-commerce de Venta de Vasos

**Versión**: 1.0
**Última actualización**: Febrero 2026
**Estado**: En Desarrollo
**Contexto**: E-commerce chileno de venta de vasos

---

## Índice

1. [Stack Tecnológico](#1-stack-tecnológico)
2. [Arquitectura de Software](#2-arquitectura-de-software)
3. [Diseño de Base de Datos](#3-diseño-de-base-de-datos)
4. [Autenticación y Seguridad](#4-autenticación-y-seguridad)
5. [Experiencia de Usuario (UX) y Performance](#5-experiencia-de-usuario-ux-y-performance)
6. [SEO y Marketing](#6-seo-y-marketing)
7. [Integraciones Chilenas](#7-integraciones-chilenas)
8. [Funcionalidades Críticas de Negocio](#8-funcionalidades-críticas-de-negocio)
9. [Infraestructura y DevOps](#9-infraestructura-y-devops)
10. [Testing y Calidad de Código](#10-testing-y-calidad-de-código)
11. [Monitoreo y Observabilidad](#11-monitoreo-y-observabilidad)
12. [Runbooks Operacionales](#12-runbooks-operacionales)

---

## 1. Stack Tecnológico

Stack moderno ("Modern Stack") priorizando seguridad de tipos, escalabilidad, performance y soberanía de datos (Self-Hosted).

### Core & Frontend

- **Next.js 14+**: App Router (servidor-first, generación estática y dinámica)
- **React 18+**: Para componentes de UI interactivos
- **TypeScript**: Modo estricto (`strict: true`)
- **CSS Modules**: Encapsulamiento de estilos sin frameworks pesados

### Backend

- **Prisma**: ORM tipado para operaciones en base de datos
- **Server Actions**: Mutaciones seguras (reemplazo de APIs REST internas)
- **Zod**: Validación de esquemas en runtime

### Base de Datos

- **PostgreSQL 15+**: RDBMS relacional, transaccional, con soporte para JSON
- **Implementación**: Self-hosted en Docker para soberanía de datos

### Almacenamiento de Media

- **MinIO**: Object Storage compatible con S3, self-hosted en Docker
- **Formatos**: WebP/AVIF para optimización de imágenes

### Infraestructura

- **Docker Compose**: Orquestación local y producción
- **Git**: Versionamiento con GitHub
- **Node.js 20 LTS**: Runtime de ejecución

### Herramientas de Desarrollo

- **ESLint + Prettier**: Linting y formateo de código
- **Jest + Playwright**: Testing unitario e integración
- **GitHub Actions**: CI/CD automatizado

---

## 2. Arquitectura de Software

Arquitectura nativa de Next.js (App Router) con patrón de **Data Colocation** y responsabilidades claras.

### A. Server Components (Lógica y Data Fetching)

**Ubicación**: `src/app/` (rutas)

**Responsabilidades**:

- Consultar PostgreSQL directamente vía Prisma
- Renderizar HTML en el servidor (SSR)
- Eliminar necesidad de APIs REST internas para lectura
- Operaciones permitidas: `async/await`, acceso directo a BD

**Ejemplo**:

```typescript
// src/app/productos/page.tsx
import { prisma } from '@/lib/prisma';

export default async function ProductosPage() {
  const productos = await prisma.producto.findMany({
    where: { activo: true },
    orderBy: { nombre: 'asc' }
  });
  
  return (
    <div>
      {productos.map(p => (
        <ProductCard key={p.id} producto={p} />
      ))}
    </div>
  );
}
```

### B. Client Components (Interactividad)

**Ubicación**: `src/components/`

**Responsabilidades**:

- Manejar eventos del usuario (clicks, inputs, cambios)
- Gestionar estado local con `useState`, `useReducer`
- Usar hooks como `useEffect`, `useCallback`
- Comunicar con Server Actions para mutaciones

**Convenios**:

- Directiva `'use client'` al inicio del archivo
- Nombres: PascalCase (ej: `ProductCard.tsx`)
- Props tipadas con interfaces

**Ejemplo**:

```typescript
'use client';

import { useState } from 'react';
import { agregarAlCarrito } from '@/actions/carrito';

export function AgregarAlCarritoBtn({ productoId }: { productoId: string }) {
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  async function handleClick() {
    setCargando(true);
    try {
      const resultado = await agregarAlCarrito(productoId);
      if (resultado.exito) {
        setMensaje('✓ Agregado al carrito');
      } else {
        setMensaje('✗ Error: ' + resultado.error);
      }
    } finally {
      setCargando(false);
    }
  }

  return (
    <button onClick={handleClick} disabled={cargando}>
      {cargando ? 'Agregando...' : 'Agregar al carrito'}
    </button>
  );
}
```

### C. Server Actions (Mutaciones)

**Ubicación**: `src/actions/`

**Responsabilidades**:

- Procesar formularios (contacto, checkout)
- Validar reglas de negocio
- Escribir en base de datos
- Revalidar caché con `revalidatePath()` o `revalidateTag()`
- Manejo de errores con `try/catch`

**Convenios**:

- Directiva `'use server'` al inicio
- Nombres en camelCase con prefijo verbal (ej: `crearPedido`, `actualizarStock`)
- Validación con Zod siempre antes de escribir
- Retorno tipado: `{ exito: boolean, error?: string, datos?: T }`

**Ejemplo**:

```typescript
'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const CrearProductoSchema = z.object({
  nombre: z.string().min(3, 'Mínimo 3 caracteres'),
  precio: z.number().positive('Debe ser mayor a 0'),
  stock: z.number().int().nonnegative()
});

export async function crearProducto(datos: unknown) {
  const validado = CrearProductoSchema.parse(datos); // Lanza error si no es válido
  
  try {
    const producto = await prisma.producto.create({
      data: {
        nombre: validado.nombre,
        precio: validado.precio,
        stock: validado.stock
      }
    });
  
    revalidatePath('/admin/productos');
    return { exito: true, datos: producto };
  } catch (error) {
    return { exito: false, error: 'Error al crear producto' };
  }
}
```

### D. Modelo (Data Access Layer)

**Ubicación**: `prisma/schema.prisma`

**Definiciones**:

- Esquema de BD tipado
- Relaciones entre entidades
- Validaciones a nivel ORM

**Convenios**:

- Todos los modelos incluyen campos: `id` (UUID), `createdAt`, `updatedAt`
- Índices en campos frecuentemente consultados
- Relaciones explícitas

---

## 3. Diseño de Base de Datos

### Diagrama de Entidades

```
┌─────────────────┐
│    Usuario      │
├─────────────────┤
│ id (PK)         │
│ email (UNIQUE)  │
│ telefono        │
│ nombre          │
│ direccion       │
│ esAdmin         │
│ createdAt       │
└─────────────────┘
        │ 1
        │
        │ M
        │
    ┌───────────────────┐
    │   Pedido          │
    ├───────────────────┤
    │ id (PK)           │
    │ usuarioId (FK)    │
    │ estado            │
    │ total             │
    │ metodoPago        │
    │ createdAt         │
    └───────────────────┘
        │ 1
        │
        │ M
        │
    ┌──────────────────────┐
    │  ItemPedido          │
    ├──────────────────────┤
    │ id (PK)              │
    │ pedidoId (FK)        │
    │ productoId (FK)      │
    │ cantidad             │
    │ precioUnitario       │
    └──────────────────────┘

┌──────────────────────┐
│    Producto          │
├──────────────────────┤
│ id (PK)              │
│ nombre               │
│ descripcion          │
│ precio               │
│ stock                │
│ imagenUrl            │
│ activo               │
│ createdAt            │
│ updatedAt            │
└──────────────────────┘

┌──────────────────────┐
│  ContactoFormulario  │
├──────────────────────┤
│ id (PK)              │
│ nombre               │
│ email                │
│ mensaje              │
│ leido                │
│ createdAt            │
└──────────────────────┘
```

### Schema Prisma (Versión Inicial)

```prisma
// prisma/schema.prisma

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Usuario {
  id        String    @id @default(cuid())
  email     String    @unique
  telefono  String?
  nombre    String
  direccion String?
  esAdmin   Boolean   @default(false)
  
  pedidos   Pedido[]
  
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  
  @@index([email])
}

model Producto {
  id          String    @id @default(cuid())
  nombre      String
  descripcion String?
  precio      Float
  stock       Int
  imagenUrl   String?   // URL en MinIO
  activo      Boolean   @default(true)
  
  itemsPedido ItemPedido[]
  
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  @@index([activo])
  @@index([nombre])
}

model Pedido {
  id           String    @id @default(cuid())
  usuarioId    String
  usuario      Usuario   @relation(fields: [usuarioId], references: [id])
  
  estado       String    @default("pendiente") // pendiente, pagado, enviado, entregado, cancelado
  total        Float
  metodoPago   String    // transferencia, webpay, mercadopago
  
  items        ItemPedido[]
  
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  
  @@index([usuarioId])
  @@index([estado])
  @@index([createdAt])
}

model ItemPedido {
  id              String    @id @default(cuid())
  pedidoId        String
  pedido          Pedido    @relation(fields: [pedidoId], references: [id], onDelete: Cascade)
  
  productoId      String
  producto        Producto  @relation(fields: [productoId], references: [id])
  
  cantidad        Int
  precioUnitario  Float     // Precio al momento de compra
  
  createdAt       DateTime  @default(now())
  
  @@index([pedidoId])
  @@index([productoId])
}

model ContactoFormulario {
  id        String    @id @default(cuid())
  nombre    String
  email     String
  mensaje   String
  leido     Boolean   @default(false)
  
  createdAt DateTime  @default(now())
  
  @@index([leido])
  @@index([createdAt])
}
```

### Consideraciones de Concurrencia

**Problema**: Dos usuarios compran el último vaso simultáneamente.

**Solución**: Transacciones con locks optimistas.

```typescript
export async function crearPedido(usuarioId: string, items: ItemCarrito[]) {
  try {
    const resultado = await prisma.$transaction(async (tx) => {
      // Verificar stock actual
      for (const item of items) {
        const producto = await tx.producto.findUnique({
          where: { id: item.productoId }
        });
      
        if (!producto || producto.stock < item.cantidad) {
          throw new Error(`Stock insuficiente: ${producto?.nombre}`);
        }
      }
    
      // Restar stock
      for (const item of items) {
        await tx.producto.update({
          where: { id: item.productoId },
          data: { stock: { decrement: item.cantidad } }
        });
      }
    
      // Crear pedido
      const pedido = await tx.pedido.create({
        data: {
          usuarioId,
          estado: 'pendiente',
          total: items.reduce((s, i) => s + (i.precio * i.cantidad), 0),
          items: {
            createMany: {
              data: items.map(i => ({
                productoId: i.productoId,
                cantidad: i.cantidad,
                precioUnitario: i.precio
              }))
            }
          }
        }
      });
    
      return pedido;
    });
  
    return { exito: true, datos: resultado };
  } catch (error) {
    return { exito: false, error: error.message };
  }
}
```

---

## 4. Autenticación y Seguridad

### Autenticación (NextAuth.js)

```typescript
// src/lib/auth.ts
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";

export const authOptions = {
  providers: [
    CredentialsProvider({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
      
        const usuario = await prisma.usuario.findUnique({
          where: { email: credentials.email }
        });
      
        if (!usuario) return null;
      
        // Verificar contraseña con bcrypt
        const contraseñaValida = await bcrypt.compare(
          credentials.password,
          usuario.passwordHash
        );
      
        if (!contraseñaValida) return null;
      
        return {
          id: usuario.id,
          email: usuario.email,
          nombre: usuario.nombre,
          esAdmin: usuario.esAdmin
        };
      }
    })
  ],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.esAdmin = user.esAdmin;
      }
      return token;
    },
    session: async ({ session, token }) => {
      session.usuario = {
        ...session.usuario,
        esAdmin: token.esAdmin
      };
      return session;
    }
  },
  pages: {
    signIn: "/login",
    signOut: "/logout"
  }
};

export const { handlers, auth } = NextAuth(authOptions);
```

### Middleware de Protección

```typescript
// src/middleware.ts
import { auth } from '@/lib/auth';

export const middleware = auth((req) => {
  const esAdmin = req.auth?.user?.esAdmin;
  
  if (req.nextUrl.pathname.startsWith('/admin') && !esAdmin) {
    return Response.redirect(new URL('/login', req.url));
  }
});

export const config = {
  matcher: ['/admin/:path*', '/api/:path*']
};
```

### Validación de Datos (Zod)

Nunca confiar en datos del cliente. Validar siempre en Server Actions:

```typescript
'use server';

import { z } from 'zod';

const PedidoSchema = z.object({
  usuarioId: z.string().cuid(),
  items: z.array(z.object({
    productoId: z.string().cuid(),
    cantidad: z.number().int().positive()
  }))
});

export async function crearPedido(datos: unknown) {
  // Validación en runtime
  const { usuarioId, items } = PedidoSchema.parse(datos);
  // ... resto de la lógica
}
```

### Rate Limiting

Proteger contra brute-force y spam:

```typescript
// src/lib/rateLimit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN
});

export const contactoRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '1 h'), // 5 requests por hora
  analytics: true
});

// En Server Action:
export async function enviarContacto(datos: unknown) {
  const { success } = await contactoRateLimit.limit('contacto');
  
  if (!success) {
    return { exito: false, error: 'Demasiadas solicitudes. Intenta más tarde.' };
  }
  
  // ... procesar contacto
}
```

---

## 5. Experiencia de Usuario (UX) y Performance

### Estrategia de Imágenes

**Optimización de Media**:

- Formato: WebP/AVIF (reducción de 30-50% en tamaño)
- Lazy loading nativo con `loading="lazy"`
- Responsive images con `srcSet`
- Servidor: MinIO con CDN frontal (Nginx)

```tsx
// src/components/ProductImage.tsx
import Image from 'next/image';

export function ProductImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={300}
      height={300}
      loading="lazy"
      placeholder="blur"
      blurDataURL="data:image/svg+xml,%3Csvg..."
      quality={75} // Compression
    />
  );
}
```

### Sincronización del Carrito (Local Storage + BD)

**Flujo**:

1. Cliente: Productos en Local Storage (rápido)
2. Login: Sincronizar Local Storage → BD
3. Checkout: Validar stock en BD (fuente única de verdad)

```typescript
// src/lib/carrito.ts
export const CarritoStore = {
  obtener: () => {
    if (typeof window === 'undefined') return [];
    return JSON.parse(localStorage.getItem('carrito') || '[]');
  },
  
  agregar: (productoId: string, cantidad: number) => {
    const carrito = CarritoStore.obtener();
    const existente = carrito.find((item: any) => item.productoId === productoId);
  
    if (existente) {
      existente.cantidad += cantidad;
    } else {
      carrito.push({ productoId, cantidad });
    }
  
    localStorage.setItem('carrito', JSON.stringify(carrito));
  },
  
  limpiar: () => {
    localStorage.removeItem('carrito');
  }
};

// Server Action para sincronizar
export async function sincronizarCarrito(carritoLocal: any[]) {
  const usuarioId = await obtenerUsuarioActual();
  
  // Validar cada producto en BD
  const carritoValido = await Promise.all(
    carritoLocal.map(async (item) => {
      const producto = await prisma.producto.findUnique({
        where: { id: item.productoId }
      });
    
      return {
        ...item,
        cantidad: Math.min(item.cantidad, producto?.stock || 0)
      };
    })
  );
  
  return carritoValido;
}
```

### Error Boundaries y Páginas de Error

```typescript
// src/app/not-found.tsx
export default function NotFound() {
  return (
    <div className={styles.errorContainer}>
      <h1>404</h1>
      <p>La página que buscas no existe.</p>
      <a href="/">← Volver al inicio</a>
    </div>
  );
}

// src/app/error.tsx
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className={styles.errorContainer}>
      <h1>Algo salió mal</h1>
      <p>Estamos trabajando para resolver el problema.</p>
      <button onClick={() => reset()}>Intentar nuevamente</button>
    </div>
  );
}
```

### Geolocalización "Zero Cost"

```tsx
// src/app/contacto/page.tsx
export default function ContactoPage() {
  return (
    <div>
      <h1>Ubicación</h1>
    
      {/* Mapa estático (sin API calls) */}
      <iframe
        width="100%"
        height="400"
        frameBorder="0"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3329.1234567!2d-70.6!3d-33.4!..."
      />
    
      {/* Botones para navegar con app nativa */}
      <a href="https://waze.com/ul?ll=-33.4,-70.6">Abrir en Waze</a>
      <a href="https://maps.google.com/?q=-33.4,-70.6">Abrir en Google Maps</a>
    </div>
  );
}
```

---

## 6. SEO y Marketing

### Metadatos Dinámicos

```typescript
// src/app/productos/[id]/page.tsx
import { prisma } from '@/lib/prisma';
import { Metadata } from 'next';

export async function generateMetadata({
  params
}: {
  params: { id: string }
}): Promise<Metadata> {
  const producto = await prisma.producto.findUnique({
    where: { id: params.id }
  });

  return {
    title: `${producto?.nombre} - Vasos Tienda`,
    description: producto?.descripcion || 'Compra vasos de calidad',
    openGraph: {
      title: producto?.nombre,
      description: producto?.descripcion,
      images: [
        {
          url: producto?.imagenUrl || '/og-image.png',
          width: 1200,
          height: 630,
          alt: producto?.nombre
        }
      ],
      type: 'product',
      // Precio y disponibilidad
      url: `https://tudominio.cl/productos/${producto?.id}`
    },
    // Para Twitter
    twitter: {
      card: 'summary_large_image',
      title: producto?.nombre,
      description: producto?.descripcion,
      images: [producto?.imagenUrl || '/og-image.png']
    }
  };
}

export default async function ProductoPage({ params }: { params: { id: string } }) {
  const producto = await prisma.producto.findUnique({
    where: { id: params.id }
  });

  return (
    <article>
      <h1>{producto?.nombre}</h1>
      {/* ... */}
    </article>
  );
}
```

### Sitemap y Robots.txt

```typescript
// src/app/sitemap.ts
import { prisma } from '@/lib/prisma';

export default async function sitemap() {
  const productos = await prisma.producto.findMany({
    where: { activo: true },
    select: { id: true, updatedAt: true }
  });

  return [
    {
      url: 'https://tudominio.cl',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1
    },
    {
      url: 'https://tudominio.cl/productos',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9
    },
    ...productos.map(p => ({
      url: `https://tudominio.cl/productos/${p.id}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8
    }))
  ];
}

// src/app/robots.ts
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api']
    },
    sitemap: 'https://tudominio.cl/sitemap.xml'
  };
}
```

---

## 7. Integraciones Chilenas

### Pagos: Webpay Plus (Transbank)

Abstracción con interfaz genérica para flexibilidad:

```typescript
// src/lib/payment/IPaymentProcessor.ts
export interface IPaymentProcessor {
  crearTransaccion(montoEnPesos: number, orderId: string): Promise<{
    token: string;
    url: string;
  }>;
  
  confirmarTransaccion(token: string): Promise<{
    codigo: string;
    estado: 'aprobado' | 'rechazado';
    monto: number;
  }>;
}

// src/lib/payment/WebpayProcessor.ts
import { WebpayPlus } from 'transbank-sdk';

export class WebpayProcessor implements IPaymentProcessor {
  private webpay = new WebpayPlus({
    commerceCode: process.env.WEBPAY_COMMERCE_CODE,
    apiKey: process.env.WEBPAY_API_KEY,
    environment: 'PRODUCTION'
  });

  async crearTransaccion(montoEnPesos: number, orderId: string) {
    const response = await this.webpay.transaction.create({
      buyOrder: orderId,
      sessionId: `session_${orderId}`,
      amount: Math.round(montoEnPesos),
      returnUrl: `${process.env.BASE_URL}/api/webpay/callback`
    });

    return {
      token: response.token,
      url: response.url
    };
  }

  async confirmarTransaccion(token: string) {
    const response = await this.webpay.transaction.commit({
      token
    });

    return {
      codigo: response.responseCode,
      estado: response.status === 'AUTHORIZED' ? 'aprobado' : 'rechazado',
      monto: response.amount
    };
  }
}

// src/lib/payment/index.ts
let processor: IPaymentProcessor;

if (process.env.PAYMENT_PROVIDER === 'webpay') {
  processor = new WebpayProcessor();
} else if (process.env.PAYMENT_PROVIDER === 'mercadopago') {
  processor = new MercadoPagoProcessor();
} else {
  // Fallback: transferencia manual
  processor = new TransferenciaManualProcessor();
}

export default processor;
```

**Server Action para Checkout**:

```typescript
// src/actions/checkout.ts
'use server';

import paymentProcessor from '@/lib/payment';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function iniciarPago(pedidoId: string) {
  const pedido = await prisma.pedido.findUnique({
    where: { id: pedidoId },
    include: { items: true }
  });

  if (!pedido) {
    return { exito: false, error: 'Pedido no encontrado' };
  }

  try {
    const { token, url } = await paymentProcessor.crearTransaccion(
      pedido.total,
      pedido.id
    );

    // Guardar token temporalmente
    await prisma.pedido.update({
      where: { id: pedidoId },
      data: { tokenPago: token }
    });

    return { exito: true, url };
  } catch (error) {
    return { exito: false, error: 'Error al procesar pago' };
  }
}

export async function confirmarPago(token: string) {
  try {
    const resultado = await paymentProcessor.confirmarTransaccion(token);

    const pedido = await prisma.pedido.findFirst({
      where: { tokenPago: token }
    });

    if (!pedido) {
      return { exito: false, error: 'Pedido no encontrado' };
    }

    if (resultado.estado === 'aprobado') {
      await prisma.pedido.update({
        where: { id: pedido.id },
        data: {
          estado: 'pagado',
          tokenPago: null
        }
      });

      revalidatePath(`/mi-cuenta/pedidos`);
      return { exito: true, pedidoId: pedido.id };
    } else {
      return { exito: false, error: 'Pago rechazado' };
    }
  } catch (error) {
    return { exito: false, error: 'Error al confirmar pago' };
  }
}
```

### Envíos: Starken / Chilexpress

Interfaz genérica para proveedores de envíos:

```typescript
// src/lib/shipping/IShippingProvider.ts
export interface IShippingProvider {
  cotizar(peso: number, cPostal: string): Promise<{
    precio: number;
    diasEstimados: number;
  }>;
  
  crearEnvio(pedidoId: string, destinatario: Destinatario): Promise<{
    numeroSeguimiento: string;
  }>;
}

// src/lib/shipping/StarkenProvider.ts
export class StarkenProvider implements IShippingProvider {
  async cotizar(peso: number, cPostal: string) {
    // Llamar API de Starken
    const response = await fetch('https://api.starken.cl/quote', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STARKEN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        peso_kg: peso / 1000,
        codigo_postal: cPostal
      })
    });

    const data = await response.json();
    return {
      precio: data.costo,
      diasEstimados: data.dias_estimados
    };
  }

  async crearEnvio(pedidoId: string, destinatario: Destinatario) {
    const response = await fetch('https://api.starken.cl/shipment', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STARKEN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        numero_pedido: pedidoId,
        nombre: destinatario.nombre,
        direccion: destinatario.direccion,
        ciudad: destinatario.ciudad,
        region: destinatario.region,
        codigo_postal: destinatario.codigoPostal
      })
    });

    const data = await response.json();
    return { numeroSeguimiento: data.numero_envio };
  }
}
```

### Impuestos (IVA 19%)

```typescript
// src/lib/impuestos.ts
export const TASA_IVA = 0.19;

export function calcularConIVA(montoNeto: number): {
  neto: number;
  iva: number;
  total: number;
} {
  const iva = montoNeto * TASA_IVA;
  const total = montoNeto + iva;

  return {
    neto: Math.round(montoNeto * 100) / 100,
    iva: Math.round(iva * 100) / 100,
    total: Math.round(total * 100) / 100
  };
}
```

---

## 8. Funcionalidades Críticas de Negocio

### Panel de Administración

```typescript
// src/app/admin/layout.tsx
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.esAdmin) {
    redirect('/login');
  }

  return (
    <div>
      <nav className={styles.adminNav}>
        <a href="/admin">Dashboard</a>
        <a href="/admin/productos">Productos</a>
        <a href="/admin/pedidos">Pedidos</a>
        <a href="/admin/usuarios">Usuarios</a>
        <a href="/admin/contactos">Contactos</a>
      </nav>
      <main>{children}</main>
    </div>
  );
}

// src/app/admin/productos/page.tsx
import { prisma } from '@/lib/prisma';
import { CrearProductoForm } from '@/components/admin/CrearProductoForm';
import { TablaProductos } from '@/components/admin/TablaProductos';

export default async function ProductosAdminPage() {
  const productos = await prisma.producto.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div>
      <h1>Gestión de Productos</h1>
      <CrearProductoForm />
      <TablaProductos productos={productos} />
    </div>
  );
}
```

### Gestión de Stock

```typescript
// src/actions/stock.ts
'use server';

import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ActualizarStockSchema = z.object({
  productoId: z.string().cuid(),
  nuevaCantidad: z.number().int().nonnegative()
});

export async function actualizarStock(datos: unknown) {
  const { productoId, nuevaCantidad } = ActualizarStockSchema.parse(datos);

  try {
    const producto = await prisma.producto.update({
      where: { id: productoId },
      data: { stock: nuevaCantidad }
    });

    return { exito: true, datos: producto };
  } catch (error) {
    return { exito: false, error: 'Error al actualizar stock' };
  }
}

// Alerta de stock bajo
export async function obtenerProductosBajoStock(umbral: number = 5) {
  return await prisma.producto.findMany({
    where: {
```
