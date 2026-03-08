# Errores y Consideraciones - No Cometer Nuevamente

## 📋 Principios y Buenas Prácticas

### Arquitectura y Diseño
- ✅ **Siempre aplicar principios SOLID**
  - Single Responsibility: Cada función/clase debe tener una única responsabilidad
  - Open/Closed: Abierto para extensión, cerrado para modificación
  - Liskov Substitution: Los subtipos deben ser sustituibles por sus tipos base
  - Interface Segregation: Interfaces específicas en lugar de interfaces generales
  - Dependency Inversion: Depender de abstracciones, no de implementaciones concretas

- ✅ **Refactorizar siempre que sea posible**
  - No duplicar código
  - Extraer lógica común a funciones/servicios compartidos
  - Mantener funciones pequeñas y enfocadas
  - Usar nombres descriptivos y autoexplicativos

- ✅ **Verificar rutas existentes ANTES de crear nuevas**
  - Revisar los archivos `cmd/server/main.go` de cada microservicio
  - Verificar qué endpoints están realmente implementados en los handlers
  - Documentar las rutas disponibles antes de usarlas en el frontend
  - NO asumir que una ruta existe sin verificarla

- ✅ **Clean Code y Mantenibilidad**
  - Código autoexplicativo
  - Comentarios solo cuando sea necesario explicar el "por qué", no el "qué"
  - Consistencia en nombres de variables, funciones y archivos
  - Evitar magic numbers y strings hardcodeadas

### Microservicios
- ✅ **Respetar la separación de responsabilidades**
  - Catalog Service: Solo productos y precios
  - Order Service: Solo órdenes y carritos
  - Tracking Service: Solo seguimiento y ubicación
  - API Gateway: Solo enrutamiento y autenticación

- ✅ **Verificar endpoints en ambos lados**
  - Backend: Implementar handler en el microservicio
  - API Gateway: Agregar ruta de proxy
  - Frontend: Usar la ruta correcta en apiClient

### Seguridad
- ✅ **Validación en capas**
  - API Gateway: Validación de JWT y roles
  - Microservicios: Re-validación de userID y permisos
  - Frontend: Validación de inputs antes de enviar

- ✅ **Panic Prevention**
  - Siempre usar type assertions con `ok` check
  - Validar nil checks en operaciones de Redis/Database
  - Manejar errores explícitamente, nunca ignorarlos

---

## 🚨 Errores Cometidos

### Error #1: Crear rutas de admin sin verificar backend existente
**Fecha**: 7 de marzo de 2026
**Contexto**: Implementación del panel de administración

**❌ Lo que hice mal:**
- Creé rutas en API Gateway como `/admin/orders`, `/admin/users`, `/admin/shipments`, `/admin/reports/*` sin verificar primero si existían endpoints correspondientes en los microservicios backend
- Asumí que los servicios tenían implementados endpoints de administración cuando en realidad solo tenían endpoints básicos
- Esto causó errores 404, NetworkError y "Sesión expirada" en el frontend

**✅ Lo que debí hacer:**
1. **PRIMERO**: Revisar los archivos `cmd/server/main.go` de cada servicio
2. **SEGUNDO**: Usar mocks con `console.warn()` para funcionalidad pendiente
3. **TERCERO**: Implementar siempre en el orden: Backend → Gateway → Frontend

**Lección aprendida:**
> **NUNCA crear rutas de frontend/gateway sin verificar que existan en el backend**. Flujo obligatorio: Backend → Gateway → Frontend.

```typescript
// ❌ MAL: Asumir que la ruta existe
export async function getAllOrders() {
  return await apiClient.get('/admin/orders'); // Esta ruta no existe
}

// ✅ BIEN: Mock hasta implementar el backend
export async function getAllOrders() {
  console.warn('getAllOrders: Backend endpoint not implemented yet');
  return [];
}
```

---

### Error #2: Propiedad incorrecta en interfaz Order
**Fecha**: 7 de marzo de 2026
**Contexto**: Componente de órdenes en admin panel

**❌ Lo que hice mal:**
- Usé `order.total_amount` en el componente cuando la interfaz `Order` define el campo como `total_clp`
- Causó error de TypeScript en compilación

**Lección aprendida:**
> Siempre verificar las interfaces de TypeScript antes de usar propiedades. Confiar en el autocompletado del IDE.

---

### Error #3: Falta de handler OPTIONS para CORS preflight
**Fecha**: 7 de marzo de 2026
**Contexto**: API Gateway CORS configuration

**❌ Lo que hice mal:**
- Configuré CORS headers pero no implementé handler explícito para OPTIONS en rutas protegidas
- El navegador enviaba preflight OPTIONS antes de PUT/DELETE y recibía 404

**✅ Lo que debí hacer:**
```go
api.HandleFunc("/products/{id}", func(w http.ResponseWriter, r *http.Request) {
    w.WriteHeader(http.StatusOK)
}).Methods("OPTIONS")
```

**Lección aprendida:**
> En endpoints con autenticación, siempre agregar handler OPTIONS explícito para CORS preflight.

---

### Error #4: Cookies httpOnly bloqueando acceso desde cliente
**Fecha**: 7 de marzo de 2026
**Contexto**: Autenticación JWT y acceso desde apiClient

**❌ Lo que hice mal:**
- Guardé el token JWT con `httpOnly: true` en un Server Action
- El `apiClient` corre en el navegador y usa `document.cookie` para leer el token
- Las cookies `httpOnly` NO son accesibles desde JavaScript del navegador

**✅ Solución implementada:**
```typescript
cookieStore.set('auth_token', token, {
  httpOnly: false, // Permite lectura desde document.cookie
  secure: false,   // false para HTTP en desarrollo
  sameSite: 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60,
});
```

**Logs que revelan este problema:**
```
ip="172.18.0.9" method=POST path=/api/v1/auth/login status=200   ← container OK
ip="172.18.0.1" method=GET  path=/api/v1/admin/orders status=401 ← browser SIN token
```
IP diferente = contexto diferente (container vs browser)

**Lección aprendida:**
> Si usas `httpOnly: true`, el JS del cliente NO puede leer la cookie. Decidir: httpOnly + Server Actions (seguro) vs httpOnly: false + client fetching (simple).

---

### Error #5: Cache de navegador después de rebuild de frontend
**Fecha**: 8 de marzo de 2026
**Contexto**: Panel de admin no accesible después de rebuild

**❌ Lo que sucedió:**
- Después de rebuild el frontend mostraba "Sesión expirada" aunque el backend funcionaba
- El navegador ejecutaba JavaScript cacheado de la versión anterior

**✅ Solución - Limpieza profunda del navegador:**
```javascript
// F12 → Console → ejecutar:
localStorage.clear();
sessionStorage.clear();
document.cookie.split(";").forEach(c => {
  document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
});
location.reload(true);
```

**Indicadores de este problema:**
- `curl` al backend funciona ✅ pero frontend muestra "Sesión expirada" ❌
- NetworkError en fetch de RSC payloads
- Login exitoso pero no navega a rutas protegidas

**Lección aprendida:**
> Después de cualquier rebuild que cambie autenticación/cookies, avisar al usuario que limpie cookies y haga hard refresh (Ctrl+Shift+R).

---

### Error #6: Middleware de autenticación bloqueando CORS Preflight (OPTIONS)
**Fecha**: 8 de marzo de 2026
**Contexto**: NetworkError y 401 en peticiones cross-origin

**❌ Lo que hice mal:**
- El middleware `Authenticate` requería `Authorization` header para TODAS las peticiones
- Los navegadores NO envían este header en peticiones `OPTIONS` (preflight)
- Resultado: preflight → 401 → navegador bloqueaba petición real → `NetworkError`

**✅ Lo que debí hacer:**
```go
func (m *AuthMiddleware) Authenticate(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        // Dejar pasar OPTIONS sin autenticación
        if r.Method == http.MethodOptions {
            next.ServeHTTP(w, r)
            return
        }
        // ... resto de la autenticación
    })
}
```

**Lección aprendida:**
> NUNCA aplicar autenticación a peticiones `OPTIONS`. Son peticiones de infraestructura del navegador, no de negocio. Si las bloqueas, rompes CORS por completo.

---

### Error #7: Next.js Server Actions NO pueden setear cookies en el navegador
**Fecha**: 8 de marzo de 2026
**Contexto**: `document.cookie` vacío después de login exitoso

**❌ Lo que hice mal:**
- Usé Server Actions (`'use server'`) para llamar al API Gateway y luego `cookies().set()` para guardar el token
- `cookies().set()` en un Server Action establece la cookie en el contexto del servidor de Next.js, pero NO envía un header `Set-Cookie` al navegador del usuario
- El navegador nunca recibía la cookie → `document.cookie` vacío → apiClient sin token → 401 en todas las requests

**Diagnóstico que reveló el problema:**
```javascript
// F12 → Console, después del login:
console.log({ cookie: document.cookie, hasToken: document.cookie.includes('auth_token') });
// Resultado: { cookie: "", hasToken: false }  ← TOKEN NUNCA LLEGÓ AL NAVEGADOR
```

**✅ Solución correcta - Arquitectura en 3 partes:**

**1. Backend envía Set-Cookie header** (`api-gateway/internal/handlers/auth_handler.go`):
```go
http.SetCookie(w, &http.Cookie{
    Name:     "auth_token",
    Value:    token,
    Path:     "/",
    MaxAge:   7 * 24 * 60 * 60,
    HttpOnly: false, // Permite lectura desde JavaScript
    Secure:   false, // false para HTTP localhost
    SameSite: http.SameSiteLaxMode,
})
```

**2. Frontend hace fetch directo al API Gateway desde el navegador** (`login/page.tsx`):
```typescript
// NO usar Server Actions - fetch directo desde el navegador
const response = await fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // ← CRÍTICO: permite que el navegador guarde la cookie
  body: JSON.stringify({ email, password }),
});
```

**3. apiClient incluye cookies en todas las requests** (`api-client.ts`):
```typescript
const response = await fetch(url, {
  ...options,
  headers: mergedHeaders,
  credentials: 'include', // ← Envía cookies en requests cross-origin
});
```

**Verificación:**
```bash
# Debe mostrar Set-Cookie en la response:
curl -v http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:3000" \
  -d '{"email":"admin@vasos.cl","password":"admin123"}' 2>&1 | grep Set-Cookie

# Resultado esperado:
# Set-Cookie: auth_token=eyJ...; Path=/; Max-Age=604800; SameSite=Lax
```

**Lección aprendida:**
> Next.js Server Actions con `cookies().set()` NO establecen cookies en el navegador del usuario. Para autenticación con cookies: el **navegador** hace el fetch con `credentials: 'include'` y el **backend** envía el header `Set-Cookie`.

---

### Error #8: TypeScript strict falla en build de producción por parámetros no usados
**Fecha**: 8 de marzo de 2026
**Contexto**: `docker-compose build --no-cache frontend` fallaba con Type errors

**❌ Lo que hice mal:**
```typescript
// ❌ Parámetros declarados pero nunca usados en funciones stub:
export async function cancelOrder(orderId: number, reason: string) {
  console.warn('not implemented');
  return { message: 'Feature not implemented' };
}

// ❌ Función privada declarada pero nunca llamada:
function getAuthToken(): string | null { ... }
```
- Esto no falla en `next dev` pero SÍ falla en `next build` (producción con strict mode)

**✅ Solución:**
```typescript
// ✅ Prefijo _ indica parámetro intencionalmente ignorado:
export async function cancelOrder(_orderId: number, _reason: string) {
  console.warn('not implemented');
  return { message: 'Feature not implemented' };
}

// ✅ Eliminar funciones privadas sin uso
```

**Lección aprendida:**
> En funciones stub, usar prefijo `_` en parámetros no usados. Verificar TypeScript con `pnpm run build` antes de hacer build Docker. `next dev` es más permisivo que `next build`.

---

### Error #9: `docker-compose up -d --build` puede no rebuildar (usa cache de Docker)
**Fecha**: 8 de marzo de 2026
**Contexto**: Cambios en código no se reflejaban en el container

**❌ Lo que hice mal:**
- Usé `docker-compose up -d --build frontend` creyendo que garantizaba rebuild completo
- Docker reutilizó capas cacheadas → container levantó con código viejo
- El Container ID era el mismo → prueba de que no hubo rebuild real

**✅ Comando correcto para forzar rebuild completo:**
```bash
# Paso 1: Build sin cache (fuerza recompilar TODO)
docker-compose build --no-cache frontend

# Paso 2: Levantar el nuevo container
docker-compose up -d frontend

# Paso 3: Verificar que el Container ID cambió (debe ser diferente al anterior)
docker ps --filter name=vasos-frontend
```

**Indicador de que NO se rebuildeó:** el Container ID es igual al anterior tras el rebuild.

**Lección aprendida:**
> `--build` sin `--no-cache` puede usar cache de Docker y omitir cambios de código. Siempre usar `build --no-cache` por separado cuando se necesita garantizar que los cambios se aplican.

---

## 📚 Checklist antes de implementar features

### Backend (Go Services)
- [ ] ¿El handler está implementado en el servicio correcto?
- [ ] ¿La ruta está registrada en `cmd/server/main.go`?
- [ ] ¿Tiene validación de inputs y type assertions seguras?
- [ ] ¿Maneja errores correctamente sin panics?
- [ ] ¿Compila sin errores (`go build ./...`)?

### API Gateway
- [ ] ¿La ruta del microservicio existe y funciona?
- [ ] ¿El proxy está configurado correctamente?
- [ ] ¿Tiene el middleware de autenticación correcto (Authenticate/RequireRole)?
- [ ] ¿Tiene handler OPTIONS para todas las rutas protegidas?
- [ ] ¿El middleware Authenticate pasa OPTIONS sin requerir token?

### Frontend
- [ ] ¿Las interfaces TypeScript están sincronizadas con el backend?
- [ ] ¿Los nombres de propiedades coinciden exactamente?
- [ ] ¿El endpoint existe en el backend antes de llamarlo?
- [ ] ¿Hay manejo de errores con try/catch?
- [ ] ¿Se muestra feedback al usuario (loading, success, error)?
- [ ] ¿Los fetch usan `credentials: 'include'` para cookies cross-origin?
- [ ] ¿Los parámetros no usados en stubs tienen prefijo `_`?
- [ ] ¿`pnpm run build` pasa localmente antes de hacer build Docker?
- [ ] ¿Después de rebuild, se avisó al usuario que limpie cookies y haga hard refresh?

### Build y Deploy
- [ ] ¿Usar `docker-compose build --no-cache` para forzar rebuild completo?
- [ ] ¿El Container ID cambió después del rebuild?
- [ ] ¿El backend envía `Set-Cookie` en login/register? (`curl -v ... | grep Set-Cookie`)
- [ ] ¿`document.cookie` muestra `auth_token=eyJ...` después del login?

---

## 🎯 Reglas de Oro

1. **Verify First, Code Later** - Verificar que todo exista antes de implementar
2. **Type Safety Everywhere** - TypeScript en frontend, validación en backend
3. **Error Handling is Not Optional** - Siempre manejar errores explícitamente
4. **Code Speaks, Comments Explain Why** - Código autoexplicativo
5. **Refactor Before It's Too Late** - Refactorizar al primer signo de duplicación
6. **Test the Happy Path, Handle the Edge Cases** - Probar casos normales y extremos
7. **Security in Layers** - Validar en cada capa (Gateway, Service, Repository)
8. **SOLID is Not Optional** - Aplicar principios SOLID siempre
9. **Backend sets Cookie, Browser saves it** - Server Actions NO pueden setear cookies en el navegador
10. **No-cache for code changes** - `docker-compose build --no-cache` para garantizar que los cambios se aplican

---

## 📝 Notas Adicionales

- Este documento debe actualizarse cada vez que se cometa un error significativo
- Los errores NO son fracasos, son oportunidades de aprendizaje
- Revisar este documento antes de empezar una nueva feature
- Compartir estos errores con el equipo para evitar repetirlos

---

## 🤖 Consideraciones Avanzadas (Gemini CLI - Senior/Red Team Perspective)

### 1. Idempotencia en Operaciones Críticas
- ✅ **Problema**: Los reintentos de red (retries) pueden causar duplicidad de datos.
- ✅ **Solución**: Implementar `X-Idempotency-Key` en el header para la creación de órdenes y pagos. El backend debe verificar si ya procesó esa clave antes de ejecutar la lógica de negocio.
- **Regla**: "Si no es idempotente, no es seguro para producción".

### 2. Trazabilidad Distribuida (Correlation IDs)
- ✅ **Problema**: Es imposible rastrear un error que viaja a través de 3 microservicios solo con logs aislados.
- ✅ **Solución**: El API Gateway debe generar un `X-Correlation-ID` único para cada petición y propagarlo a todos los microservicios mediante headers.
- **Regla**: "Cada log debe llevar el ID de la transacción original".

### 3. Resiliencia y Fallos en Cascada (Graceful Degradation)
- ✅ **Problema**: Si el `notification-service` está caído, el `order-service` no debería fallar al crear una orden.
- ✅ **Solución**: Usar colas de mensajes (RabbitMQ/Redis Streams) para comunicaciones no críticas o implementar Circuit Breakers.
- **Regla**: "Falla rápido, pero no tumbes el sistema completo".

### 4. Seguridad en Logging (Data Leakage)
- ✅ **Problema**: Los logs suelen ser el primer lugar donde un atacante busca credenciales o PII (Personal Identifiable Information).
- ✅ **Solución**: Implementar un middleware de logging que oculte automáticamente campos como `password`, `token`, `cvv` y `email`.
- **Regla**: "Loguea el evento, no el secreto".

### 5. Sincronización de Esquemas (Single Source of Truth)
- ✅ **Problema**: Desfase manual entre las interfaces de TypeScript y los modelos de Go.
- ✅ **Solución**: Utilizar herramientas de generación de código o compartir una carpeta de esquemas JSON/Proto que sirva de base para ambos mundos.
- **Regla**: "Si cambias el modelo en Go, el tipo en TS debe romperse en compilación, no en runtime".

### 6. Validación de Estado (Business Logic Security)
- ✅ **Problema**: Un usuario podría intentar pagar una orden que ya está marcada como `CANCELLED`.
- ✅ **Solución**: Siempre validar el estado actual en la base de datos antes de permitir una transición de estado, sin confiar en el estado enviado por el frontend.
- **Regla**: "El frontend sugiere un cambio, el backend decide si es válido según el estado actual".

---

**Última actualización**: 8 de marzo de 2026
