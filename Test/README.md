# 🧪 Test Suite - E-commerce VentaVasos

Suite de pruebas automatizadas para verificar y validar todas las páginas del e-commerce.

## 📁 Estructura

```
Test/
├── test-pages.config.ts        # Configuración de páginas a testear
├── test-pages.ts               # Script Node.js básico de pruebas HTTP
├── test-with-playwright.spec.ts # Tests E2E con Playwright (completo)
├── check-endpoints.sh          # Script bash para verificar endpoints
├── package.json                # Dependencias y scripts
├── playwright.config.ts        # Configuración de Playwright
└── README.md                   # Este archivo
```

## 🚀 Instalación

```bash
cd Test
pnpm install
```

## 📝 Scripts Disponibles

### 1. Test Rápido de Endpoints (Bash)
```bash
pnpm run test:endpoints
# o directamente
bash check-endpoints.sh
```
**Que valida**: Status HTTP 200 para cada página

### 2. Test de Páginas (Node.js)
```bash
pnpm run test:pages
```
**Que valida**: 
- Accesibilidad HTTP
- Presencia de elementos HTML críticos
- Tiempo de respuesta

### 3. Test E2E Completo (Playwright)
```bash
pnpm run test:e2e
```
**Que valida**:
- Carga completa de página
- Elementos del DOM
- Comportamiento interactivo
- Performance (tiempos de carga)
- Accesibilidad
- Responsividad (mobile/desktop)

### 4. Test E2E Interactivo (Ver en tiempo real)
```bash
pnpm run test:e2e:headed
```

### 5. Debugger de Tests
```bash
pnpm run test:e2e:debug
```

### 6. Ejecutar Todos los Tests
```bash
pnpm run test:all
```

## 🎯 Páginas Testeadas

| Página | Ruta | Elementos Validados |
|--------|------|-------------------|
| Home | `/` | Navbar, Footer, Hero |
| Shop/Tienda | `/shop` | Grid de productos, Filtros |
| Detalle Producto | `/productos/[id]` | Imagen, Precio, Botón añadir |
| Carrito | `/carrito` | Ítems del carrito, Checkout |
| Login | `/login` | Email input, Password input, Botón login |
| Registro | `/register` | Name input, Email input, Botón registro |
| Mi Cuenta | `/account` | Perfil usuario, Lista órdenes *(requiere auth)* |

## ⚙️ Variables de Entorno

```bash
# URL base del servidor
export BASE_URL=http://localhost:3000

# Ejecutar tests con la URL especificada
BASE_URL=http://localhost:3000 pnpm run test:e2e
```

## 🔍 Problemas Comunes

### Tests no encuentran la página
```bash
# Verificar que el servidor está corriendo
cd ../Front
pnpm run dev
```

### Timeout en tests
```bash
# Aumentar timeout en playwright.config.ts
# o ejecutar con menos workers
pnpm exec playwright test --workers=1
```

### Elementos no encontrados
1. Verificar que los elementos tienen `data-testid` o clases CSS esperadas
2. Revisar [Front/src/app/](../Front/src/app/) para nombres actuales
3. Actualizar selectores en `test-pages.config.ts`

## 📊 Interpretación de Resultados

### Test Exitoso ✅
```
✅ Página de Inicio: OK (124ms)
```

### Test Fallido ❌
```
❌ Página de Inicio: FAILED
   └─ Status 404: Not Found
```

### Performance
- ⏱️ < 1s: Excelente
- ⏱️ 1-2s: Bueno
- ⏱️ 2-3s: Aceptable
- ⏱️ > 3s: Revisar optimización

## 🛠️ Desarrollo

### Agregar una nueva página a testear

1. **Actualizar `test-pages.config.ts`**:
```typescript
export const PAGES_TO_TEST = [
  // ... páginas existentes
  {
    name: 'Nueva Página',
    url: '/nueva-ruta',
    requiredElements: ['[data-testid="elemento-1"]', '[data-testid="elemento-2"]'],
    expectedTitle: 'Título Esperado',
  },
];
```

2. **Agregar test en `test-with-playwright.spec.ts`**:
```typescript
test('NUEVA: Debe cargar correctamente', async ({ page }) => {
  await page.goto(`${BASE_URL}/nueva-ruta`);
  // ... validaciones
});
```

### Debugging

```bash
# Ver logs detallados
DEBUG=pw:api pnpm run test:e2e

# Pausar en punto específico
// page.pause();

# Generar video de la sesión
# (automático en tests fallidos)
```

## 📈 CI/CD Integration

### GitHub Actions
```yaml
- name: Run E2E Tests
  run: |
    cd Test
    pnpm install
    pnpm run test:e2e
```

### Pre-commit Hook
```bash
#!/bin/bash
cd Test
bash check-endpoints.sh || exit 1
```

## 🐛 Reporte de Issues

Al reportar problemas en tests, incluir:
- Output del test
- Screenshot (si aplica)
- Navegador/SO usado
- Versión de Node.js

## 📚 Referencias

- [Playwright Docs](https://playwright.dev)
- [Node.js Testing](https://nodejs.org/en/docs/)
- [Next.js Testing](https://nextjs.org/docs/testing)

---

**Última actualización**: Febrero 2026
**Mantenedor**: Equipo de QA

