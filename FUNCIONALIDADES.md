# Funcionalidades del Ecommerce

> Estado al 8 de marzo de 2026
> Leyenda: ✅ Implementado | 🔧 Parcial/Stub | ❌ Por implementar

---

## 🔐 Autenticación y Usuarios

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Login con JWT | ✅ | `POST /api/v1/auth/login` |
| Registro de usuarios | ✅ | `POST /api/v1/auth/register` |
| Logout (borrar cookie) | ✅ | Server Action: `cookies().delete('auth_token')` |
| Perfil de usuario autenticado | ✅ | `GET /api/v1/auth/me` |
| Cookie `auth_token` en navegador | ✅ | Backend envía `Set-Cookie`, frontend usa `credentials: 'include'` |
| Rate limiting por IP | ✅ | Redis, configurable por env |
| Recuperación de contraseña | ❌ | Por implementar |
| Cambio de contraseña | ❌ | Por implementar |
| OAuth (Google, GitHub) | ❌ | Por implementar |

---

## 🛍️ Catálogo de Productos

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Listar productos (con paginación) | ✅ | `GET /api/v1/products` |
| Detalle de un producto | ✅ | `GET /api/v1/products/{id}` |
| Cache de productos en Redis | ✅ | Catalog Service, TTL configurable |
| Precio dinámico por producto | ✅ | `GET /api/v1/products/{id}/price` |
| Crear producto (admin) | ✅ | `POST /api/v1/products` |
| Actualizar producto (admin) | ✅ | `PUT /api/v1/products/{id}` |
| Actualizar stock (admin) | ✅ | `PATCH /api/v1/products/{id}/stock` |
| Eliminar producto (admin) | ✅ | `DELETE /api/v1/products/{id}` |
| Filtros por categoría / precio | ❌ | Por implementar en Catalog Service |
| Búsqueda por texto | ❌ | Por implementar |
| Imágenes de producto (upload) | ❌ | Por implementar |
| Reseñas y calificaciones | ❌ | Por implementar |

---

## 🛒 Carrito de Compras

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Ver carrito del usuario | ✅ | `GET /api/v1/cart` |
| Agregar producto al carrito | ✅ | `POST /api/v1/cart/items` |
| Eliminar producto del carrito | ✅ | `DELETE /api/v1/cart/items/{product_id}` |
| Vaciar carrito completo | ✅ | `DELETE /api/v1/cart` |
| Actualizar cantidad de un item | ❌ | Por implementar (`PATCH /cart/items/{id}`) |
| Persistencia de carrito (Redis) | ✅ | Order Service |
| Carrito para usuarios no registrados | ❌ | Por implementar (carrito anónimo en localStorage) |

---

## 📦 Órdenes

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Crear orden desde carrito | ✅ | `POST /api/v1/orders` |
| Ver detalle de una orden | ✅ | `GET /api/v1/orders/{id}` |
| Historial de órdenes del usuario | ✅ | `GET /api/v1/orders/user/{user_id}` |
| Procesar pago (Webpay) | 🔧 | `POST /api/v1/orders/{id}/payment` — handler implementado, integración real pendiente |
| Webhook confirmación Webpay | 🔧 | `POST /api/v1/webhooks/webpay` — handler implementado, test en producción pendiente |
| Cancelar orden (usuario) | ❌ | Por implementar |
| Reordenar desde historial | ❌ | Por implementar |
| Factura / boleta electrónica | ❌ | Por implementar |

---

## 🚚 Tracking de Envíos

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Ver detalle de un envío | ✅ | `GET /api/v1/shipments/{id}` |
| Actualizar ubicación GPS | ✅ | `POST /api/v1/shipments/{id}/location` |
| ETA estimado de entrega | ✅ | `GET /api/v1/shipments/{id}/eta` |
| Historial de actualizaciones | ✅ | `GET /api/v1/shipments/{id}/updates` |
| Conductor activo | ✅ | `GET /api/v1/driver/{driver_id}/current` |
| Tracking en tiempo real (WebSocket) | ✅ | `WS /ws/track/{shipment_id}` — Redis pub/sub + WebSocket hub |
| Notificar al cliente en cada cambio | 🔧 | Conectado a Notification Service mediante Redis, SMS/email real pendiente |

---

## 🔔 Notificaciones

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Envío de email | 🔧 | `POST /api/v1/notifications/email` — servicio implementado, SMTP real pendiente |
| Envío de SMS | 🔧 | `POST /api/v1/notifications/sms` — servicio implementado, proveedor real pendiente |
| Notificaciones push | 🔧 | `POST /api/v1/notifications/push` — handler implementado, FCM pendiente |
| Cola de mensajes asíncrona (Redis) | ✅ | Consumer arranca con el servicio |
| Email de bienvenida al registrarse | ❌ | Por implementar (trigger en auth) |
| Email de confirmación de orden | ❌ | Por implementar (trigger en order) |
| Notificación de cambio de estado | ❌ | Por implementar (trigger en tracking) |

---

## 🛠️ Panel de Administración

### Dashboard

| Funcionalidad | Estado | Detalle |
|---|---|---|
| Estadísticas generales (KPIs) | ✅ | Productos, órdenes, ingresos, usuarios |
| Estadísticas del mes actual | ✅ | Órdenes y revenue del mes |
| Acciones rápidas | ✅ | Quick actions hacia secciones del panel |
| Órdenes recientes | ✅ | Últimas órdenes en tabla |

### Gestión de Órdenes

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Listar todas las órdenes | ✅ | `GET /api/v1/admin/orders` |
| Ver detalle de una orden | ✅ | `GET /api/v1/orders/{id}` |
| Cambiar estado de orden | ✅ | `PATCH /api/v1/admin/orders/{id}/status` |
| Cambiar estado de pago | ✅ | `PATCH /api/v1/admin/orders/{id}/payment-status` |
| Cancelar orden desde admin | 🔧 | Frontend stub — endpoint a implementar |
| Filtrar/buscar órdenes | ❌ | Por implementar |
| Exportar órdenes a CSV | 🔧 | Frontend stub (`exportOrdersCSV`) — backend pendiente |

### Gestión de Productos

| Funcionalidad | Estado | Detalle |
|---|---|---|
| Listar productos | ✅ | Usa endpoint público de catálogo |
| Crear producto | ✅ | `POST /api/v1/products` |
| Editar producto | ✅ | `PUT /api/v1/products/{id}` |
| Eliminar producto | ✅ | `DELETE /api/v1/products/{id}` |
| Actualizar stock individual | ✅ | `PATCH /api/v1/products/{id}/stock` |
| Actualizar stock masivo | 🔧 | Frontend stub (`bulkUpdateStock`) — backend pendiente |

### Gestión de Usuarios

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Listar todos los usuarios | ✅ | `GET /api/v1/admin/users` |
| Eliminar usuario | ✅ | `DELETE /api/v1/admin/users/{id}` |
| Ver detalle de un usuario | 🔧 | Frontend stub (`getUserDetails`) — endpoint pendiente |
| Cambiar rol de usuario | 🔧 | Frontend stub (`updateUserRole`) — endpoint pendiente |
| Activar / desactivar usuario | 🔧 | Frontend stub (`toggleUserStatus`) — endpoint pendiente |
| Filtrar usuarios | 🔧 | Frontend stub — backend pendiente |

### Gestión de Envíos

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Listar todos los envíos | ✅ | `GET /api/v1/admin/shipments` |
| Asignar conductor a envío | ✅ | `POST /api/v1/admin/shipments/{id}/assign` |
| Cambiar estado de envío | 🔧 | Frontend stub (`updateShipmentStatus`) — endpoint pendiente |

### Reportes

| Funcionalidad | Estado | Endpoint / Detalle |
|---|---|---|
| Reporte de ventas | ✅ | `GET /api/v1/admin/reports/sales` |
| Reporte de inventario | ✅ | `GET /api/v1/admin/reports/inventory` |
| Métricas en tiempo real | ❌ | Por implementar |
| Exportar reportes a PDF | ❌ | Por implementar |

---

## 🎨 Frontend / Páginas

| Página | Estado | Ruta |
|---|---|---|
| Home | ✅ | `/` |
| Tienda (listado de productos) | ✅ | `/` (ShopManager) |
| Detalle de producto | 🔧 | `/productos/{id}` — vista base implementada; falta integrar acciones reales (carrito/favoritos) |
| Carrito | ✅ | `/carrito` |
| Login | ✅ | `/login` |
| Registro | ✅ | `/register` |
| Mi cuenta | 🔧 | `AccountReference.tsx` — esqueleto parcial |
| Admin - Dashboard | ✅ | `/admin` |
| Admin - Órdenes | ✅ | `/admin/ordenes` |
| Admin - Productos | ✅ | `/admin/productos` |
| Admin - Usuarios | ✅ | `/admin/usuarios` |
| Admin - Envíos | ✅ | `/admin/envios` |
| Admin - Reportes | ✅ | `/admin/reportes` |
| Historial de compras (usuario) | ❌ | Por implementar |
| Checkout / paso a paso | ❌ | Por implementar |
| Página de error 404 | ❌ | Por implementar |

---

## ⚙️ Infraestructura y DevOps

| Funcionalidad | Estado | Detalle |
|---|---|---|
| PostgreSQL con schema Prisma | ✅ | BD/ con migrations y seed |
| Redis (cache + pub/sub) | ✅ | Compartido entre servicios |
| Docker Compose completo | ✅ | `docker-compose.yml` con todos los servicios |
| CORS configurado | ✅ | Origins: `localhost:3000`, `ventavasos.cl` |
| JWT con roles (USER/ADMIN) | ✅ | Middleware `Authenticate` + `RequireRole` |
| Health checks por servicio | ✅ | `/health` y `/ready` en cada servicio |
| Graceful shutdown | ✅ | Todos los servicios |
| Rate limiting | ✅ | API Gateway, basado en Redis |
| Variables de entorno | ✅ | Por servicio en `docker-compose.yml` |
| pgAdmin | ✅ | Panel de BD disponible en compose |
| CI/CD | ❌ | Por implementar |
| Staging environment | ❌ | Por implementar |
| HTTPS / certificados | ❌ | Por implementar para producción |
| Monitoring / observabilidad | ❌ | Prometheus, Grafana por implementar |

---

## 🗺️ Próximas Funcionalidades (Backlog)

### Alta Prioridad
- [ ] Integración real con **Webpay Plus** (Transbank SDK)
- [ ] Completar **detalle de producto** (acciones reales de carrito/favoritos)
- [ ] **Checkout paso a paso** (dirección → pago → confirmación)
- [ ] **Historial de órdenes** del usuario en "Mi cuenta"
- [ ] **Email de confirmación** al registrarse y al crear orden

### Media Prioridad
- [ ] **Filtros y búsqueda** en la tienda (categoría, precio, texto)
- [ ] **Cambio de rol** de usuario desde el panel admin
- [ ] **Activar/desactivar** usuario desde el panel admin
- [ ] **Exportar órdenes** a CSV desde el panel admin
- [ ] **Actualización masiva de stock** desde el panel admin
- [ ] Página **"Mi cuenta"** completa (datos personales, cambiar contraseña)
- [ ] **Recuperación de contraseña** (forgot password flow)

### Baja Prioridad / Futuro
- [ ] **Reseñas y calificaciones** de productos
- [ ] **Lista de deseos** (wishlist)
- [ ] **Cupones de descuento**
- [ ] **OAuth** (login con Google)
- [ ] **Carrito anónimo** para usuarios no registrados
- [ ] **Notificaciones push** en browser (FCM)
- [ ] **Panel de métricas** en tiempo real (WebSockets)
- [ ] **Monitoring** con Prometheus + Grafana
- [ ] **CI/CD** con GitHub Actions
- [ ] **HTTPS** para producción

---

## 📊 Resumen de Estado

| Área | ✅ Implementado | 🔧 Parcial | ❌ Pendiente |
|---|---|---|---|
| Autenticación | 5 | 0 | 3 |
| Catálogo | 7 | 0 | 4 |
| Carrito | 4 | 0 | 2 |
| Órdenes | 4 | 2 | 3 |
| Tracking | 6 | 1 | 0 |
| Notificaciones | 1 | 4 | 3 |
| Panel Admin | 12 | 8 | 4 |
| Frontend / Páginas | 9 | 1 | 5 |
| Infraestructura | 9 | 0 | 4 |
