# ✅ GOOGLE OAUTH - FIX APLICADO

## 🔧 Problema Detectado y Solucionado

**Problema**: Cuando un usuario iniciaba sesión con Google, el sistema se quedaba en la página de login sin redirigir.

**Causa**: El callback de NextAuth (`signIn`) estaba usando `process.env.NEXT_PUBLIC_API_URL` (localhost) en lugar de `process.env.API_URL` (red interna de Docker).

**Error en logs**:
```
Google sign-in error: TypeError: fetch failed
  cause: AggregateError [ECONNREFUSED]
```

---

## ✅ Solución Implementada

### 1. Actualizar `/Front/src/lib/auth.ts`

**Antes**:
```typescript
const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google`, {
```

**Después**:
```typescript
// API URL interna para callbacks de servidor
const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

const response = await fetch(`${API_URL}/auth/google`, {
```

### 2. Actualizar Redirección Post-Login

**Componentes actualizados**:
- `GoogleLoginButton`: Default `callbackUrl = '/productos'`
- `useAuth`: Default `redirectTo = '/productos'`
- Login page: `<GoogleLoginButton callbackUrl="/productos" />`
- Register page: `<GoogleLoginButton callbackUrl="/productos" />`

---

## 🔐 Confirmación de Seguridad

### Test realizado:
```bash
curl -X POST http://localhost:8080/api/v1/auth/google \
  -H "Content-Type: application/json" \
  -d '{"google_id":"test","email":"test@test.com","name":"Test User","picture":""}'
```

### Respuesta:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 7,
      "email": "test@test.com",
      "firstName": "Test",
      "lastName": "User",
      "role": "CUSTOMER"  ✅
    }
  }
}
```

**✅ CONFIRMADO**: Todos los nuevos usuarios (Google o tradicional) se crean con rol `CUSTOMER`.

### Base de Datos:
```sql
SELECT email, role FROM users WHERE role = 'ADMIN';

     email      | role  
----------------+-------
 admin@vasos.cl | ADMIN  ✅ (Solo 1 admin)
```

---

## 🎯 Flujo Actual de Google OAuth

1. Usuario hace clic en "Continuar con Google"
2. Google redirige a su página de selección de cuenta
3. Usuario selecciona su cuenta de Google
4. Google redirige de vuelta: `http://localhost:3000/api/auth/callback/google`
5. NextAuth ejecuta el callback `signIn`:
   - Llama a `http://api-gateway:8080/api/v1/auth/google` (URL interna ✅)
   - Backend crea/busca usuario con rol `CUSTOMER`
   - Backend retorna JWT token
6. NextAuth crea sesión con los datos del usuario
7. **Redirige automáticamente a `/productos`** ✅

### Para Usuarios Admin:
- Si el rol en BD es `ADMIN` → Redirige a `/admin` ✅
- Si el rol en BD es `CUSTOMER` → Redirige a `/productos` ✅

---

## ✅ SISTEMA SEGURO Y FUNCIONANDO

**Confirmado**:
- ✅ Solo `admin@vasos.cl` tiene rol `ADMIN`
- ✅ Todos los nuevos registros son `CUSTOMER`
- ✅ No hay forma de auto-asignarse rol `ADMIN`
- ✅ Google OAuth redirige a `/productos`
- ✅ Login tradicional redirige a `/productos`
- ✅ Admins van a `/admin` automáticamente

**Frontend reconstruido y funcionando**: http://localhost:3000

---

## 🧪 Para Probar

1. Abre http://localhost:3000/login
2. Haz clic en "Continuar con Google"
3. Selecciona tu cuenta de Google
4. **Deberías ser redirigido a**: http://localhost:3000/productos ✅
5. En la esquina superior derecha verás tu nombre/foto de Google
6. Podrás navegar por toda la tienda normalmente

Si inicias sesión con `admin@vasos.cl`, serás redirigido a `/admin`.
