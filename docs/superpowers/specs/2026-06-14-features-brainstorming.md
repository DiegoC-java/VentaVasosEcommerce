# VentaVasosEcommerce — Feature Ideas (Brainstorming)

> Generado por superpowers:brainstorming. Estas ideas NO están implementadas.
> Revisar antes de planificar. Cada sección tiene ideas comentadas con nivel de impacto y complejidad.

---

## UX / Frontend

<!--
### [ALTA PRIORIDAD] Landing page con storytelling de marca
- Hero animado mostrando los vasos como objetos de arte
- Sección "¿Por qué chakanaglass?" con valores de marca (artesanal, chileno, calidad)
- Video background o parallax con imágenes de producto
- Impacto: ALTO | Complejidad: MEDIA

### [MEDIA] Modo oscuro completo
- Toggle dark/light mode persistido en localStorage
- Paleta dark ya tiene base en el estilo actual (#111827)
- Impacto: MEDIO | Complejidad: BAJA

### [MEDIA] Zoom de imagen en detalle de producto
- Click en imagen abre lightbox con zoom
- Swipe para navegar imágenes en mobile
- Impacto: MEDIO | Complejidad: BAJA

### [ALTA] Comparador de productos
- Sidebar deslizable para comparar hasta 3 vasos lado a lado
- Tabla de specs: material, capacidad, peso, precio
- Impacto: ALTO (B2B) | Complejidad: MEDIA

### [MEDIA] Wishlist pública compartible
- Generar link público de lista de favoritos
- Útil para regalos (cumpleaños, matrimonios)
- Impacto: MEDIO | Complejidad: BAJA

### [ALTA] Guía de medidas interactiva
- Selector visual: "¿Para qué ocasión?" → cocktail, diario, regalo, bar
- Filtra productos automáticamente
- Impacto: ALTO | Complejidad: MEDIA

### [BAJA] Realidad aumentada / 3D viewer
- Modelo 3D del vaso rotable en el browser (Three.js)
- Impacto: ALTO pero ALTO riesgo de complejidad
- Complejidad: MUY ALTA
-->

---

## Checkout / Pagos

<!--
### [ALTA PRIORIDAD] Carrito persistente cross-device
- Guardar carrito en cuenta del usuario (ya existe parcialmente)
- Sincronizar en tiempo real vía WebSocket o polling
- Impacto: ALTO | Complejidad: BAJA (backend ya lo maneja)

### [ALTA] Checkout en un paso (one-page checkout)
- Actualmente es multi-step — ofrecer opción de ver todo de una vez
- Reducir abandono de carrito
- Impacto: ALTO | Complejidad: MEDIA

### [MEDIA] Pagar con Webpay Plus (Transbank)
- Alternativa a MercadoPago para clientes que prefieren tarjeta bancaria chilena
- Requiere cuenta en Transbank, SDK disponible
- Impacto: ALTO (mercado CL) | Complejidad: MEDIA

### [MEDIA] Compra como invitado con opción de crear cuenta
- No forzar registro para comprar
- Guardar datos de orden por email sin crear cuenta
- Impacto: ALTO | Complejidad: MEDIA

### [BAJA] Suscripción mensual de vasos
- Plan suscripción: recibir un vaso nuevo cada mes
- Pagos recurrentes con MercadoPago Subscriptions
- Impacto: MEDIO | Complejidad: ALTA
-->

---

## Logística / Despacho

<!--
### [ALTA PRIORIDAD] Integración con Starken o Chilexpress API
- Calcular precio de envío real en tiempo real según comuna
- Mostrar tiempos estimados de entrega por región
- Impacto: ALTO | Complejidad: MEDIA

### [ALTA] Seguimiento de pedido en tiempo real
- Mapa embebido mostrando estado del despacho
- Notificaciones push cuando el estado cambie
- Impacto: ALTO | Complejidad: ALTA

### [MEDIA] Retiro en tienda (click & collect)
- Opción de retiro sin costo en dirección de la empresa en Copiapó
- Mostrar horario en checkout
- Impacto: MEDIO | Complejidad: BAJA

### [MEDIA] Cálculo de envío gratuito progresivo
- Barra visual en carrito mostrando "Te faltan $X para envío gratis"
- Threshold configurable desde admin
- Impacto: ALTO (incrementa ticket promedio) | Complejidad: BAJA
-->

---

## Admin / Gestión

<!--
### [ALTA PRIORIDAD] Dashboard con métricas en tiempo real
- Ventas del día / semana / mes en gráfico
- Productos más vendidos y con menos stock
- Últimas órdenes en vivo (polling cada 30s)
- Impacto: ALTO (operacional) | Complejidad: MEDIA

### [ALTA] Gestión de inventario con alertas
- Alerta cuando stock < threshold configurable por producto
- Exportar inventario a Excel (ya existe backend, conectar al frontend)
- Impacto: ALTO | Complejidad: BAJA

### [MEDIA] CMS de banners y promociones
- Editor visual para cambiar hero text, colores de temporada, banners
- Sin tocar código
- Impacto: MEDIO | Complejidad: MEDIA

### [BAJA] Multi-bodega / sucursales
- Si se expanden a Santiago, gestionar stock por bodega
- Impacto: ALTO futuro | Complejidad: MUY ALTA
-->

---

## Marketing / Fidelización

<!--
### [ALTA] Email marketing automático post-compra
- Email a los 3 días: "¿Cómo llegó tu pedido? Déjanos una reseña"
- Email a los 30 días: "¿Quieres más? Aquí tus recomendaciones"
- Requiere integración con SendGrid o similar
- Impacto: ALTO | Complejidad: MEDIA

### [ALTA] Sistema de puntos / fidelidad
- 1 CLP = 1 punto, canjear $X en descuentos
- Dashboard de puntos en "Mi cuenta"
- Impacto: ALTO (retención) | Complejidad: ALTA

### [MEDIA] Reseñas con fotos de clientes
- Permitir subir foto junto a la reseña del producto
- UGC (User Generated Content) mejora conversión
- Impacto: ALTO | Complejidad: BAJA

### [MEDIA] Programa de referidos
- Cupón único por usuario para compartir
- Si alguien compra con tu cupón, ambos ganan descuento
- Impacto: ALTO | Complejidad: MEDIA

### [BAJA] Venta mayorista / B2B
- Formulario de cotización para restaurantes, hoteles, empresas
- Precios por volumen configurables en admin
- Impacto: ALTO potencial | Complejidad: ALTA
-->

---

## Técnico / Infraestructura

<!--
### [ALTA PRIORIDAD] Tests E2E con Playwright
- Cubrir: login, agregar al carrito, checkout, pago
- Correr en CI antes de cada deploy
- Impacto: ALTO (calidad) | Complejidad: MEDIA

### [ALTA] CDN para imágenes de productos
- Migrar imágenes de MinIO a Cloudflare R2 o similar con CDN global
- Reducir tiempo de carga de imágenes en regiones fuera de Chile
- Impacto: MEDIO | Complejidad: BAJA

### [MEDIA] Cache de catálogo con Redis
- Products ya cacheados parcialmente — extender a filtros y búsqueda
- Reducir carga al DB en horarios peak
- Impacto: MEDIO | Complejidad: BAJA

### [BAJA] App mobile (React Native / Expo)
- Reutilizar lógica de servicios TS del frontend
- Push notifications para estado de pedidos
- Impacto: ALTO largo plazo | Complejidad: MUY ALTA
-->

---

> **Cómo usar este archivo:**
> 1. Descomentar la feature a trabajar
> 2. Usar `/brainstorming` para profundizar en el diseño
> 3. Usar `/writing-plans` para crear el plan de implementación
