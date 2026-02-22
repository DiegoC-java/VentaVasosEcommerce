# 📦 Migración de npm a pnpm

## ✅ Cambios Completados

Se ha migrado todo el proyecto de **npm** a **pnpm** para mejorar el rendimiento y reducir el uso de espacio en disco.

### Archivos Actualizados:

#### Dockerfiles
- ✅ `Front/Dockerfile` - Usa pnpm con corepack
- ✅ `BD/postgres/init/Dockerfile` - Usa pnpm con corepack

#### Scripts Bash
- ✅ `Front/entrypoint.sh` - `pnpm start`
- ✅ `Front/INSTALACION.sh` - `pnpm install`, `pnpm exec`
- ✅ `Front/SETUP_TAILWIND.sh` - `pnpm install`
- ✅ `Front/verificar.sh` - `pnpm install && pnpm run dev`
- ✅ `BD/postgres/init/init-db.sh` - `pnpm exec prisma`

#### Configuración
- ✅ `Makefile` - Todos los comandos usan pnpm
- ✅ `.dockerignore` - Cambios de npm a pnpm
- ✅ `Test/package.json` - Script test:all usa pnpm

#### Documentación
- ✅ `README.md` - Todos los ejemplos actualizados
- ✅ `Test/README.md` - Instrucciones con pnpm
- ✅ `Documentacion/RESUMEN_PROYECTO.md`
- ✅ `Documentacion/QUICKSTART.md`
- ✅ `Documentacion/DOC.md`
- ✅ `Documentacion/INTEGRACION.md`
- ✅ `Servicios/README.md`

#### Limpieza
- ✅ Eliminados todos los `package-lock.json`

---

## 🚀 Próximos Pasos

### 1. Instalar pnpm (si no lo tienes)

```bash
# Opción A: Usando npm (irónico, pero funciona)
npm install -g pnpm

# Opción B: Usando corepack (recomendado)
corepack enable
corepack prepare pnpm@latest --activate

# Opción C: Script de instalación
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

### 2. Instalar dependencias del proyecto

```bash
# En el directorio Front
cd Front
pnpm install

# En el directorio Test
cd ../Test
pnpm install

# En el directorio BD/postgres/init
cd ../BD/postgres/init
pnpm install
```

### 3. Generar archivos pnpm-lock.yaml

Los comandos anteriores crearán automáticamente los archivos `pnpm-lock.yaml` en cada directorio. **Estos archivos deben ser commiteados al repositorio.**

### 4. Verificar el cambio

```bash
# Desarrollo local
cd Front
pnpm run dev

# Tests
cd Test
pnpm test

# Usando Makefile
make install
make start
```

---

## 📝 Comandos Comunes

### Antes (npm) → Ahora (pnpm)

| npm | pnpm |
|-----|------|
| `npm install` | `pnpm install` |
| `npm install <pkg>` | `pnpm add <pkg>` |
| `npm install -D <pkg>` | `pnpm add -D <pkg>` |
| `npm install -g <pkg>` | `pnpm add -g <pkg>` |
| `npm uninstall <pkg>` | `pnpm remove <pkg>` |
| `npm run <script>` | `pnpm run <script>` o `pnpm <script>` |
| `npx <comando>` | `pnpm exec <comando>` o `pnpm dlx <comando>` |
| `npm update` | `pnpm update` |
| `npm list` | `pnpm list` |

### Comandos específicos de pnpm

```bash
# Ver el store de paquetes
pnpm store status

# Limpiar caché
pnpm store prune

# Verificar integridad
pnpm audit

# Actualizar pnpm
pnpm add -g pnpm
```

---

## 🎯 Ventajas de pnpm

### Rendimiento
- ⚡ Hasta 2x más rápido que npm
- 💾 Ahorra espacio en disco (store compartido)
- 🔗 Usa enlaces simbólicos y enlaces duros

### Seguridad
- 🔒 Aislamiento estricto de dependencias
- ✅ Validación de integridad integrada

### Compatibilidad
- ✨ 100% compatible con npm
- 📦 Misma estructura de package.json
- 🔄 Fácil migración

---

## ⚠️ Notas Importantes

1. **No mezcles npm y pnpm**: Si alguien del equipo ejecuta `npm install` por accidente, puede causar conflictos. Elimina `node_modules` y ejecuta `pnpm install` de nuevo.

2. **CI/CD**: Asegúrate de actualizar tus pipelines de CI/CD para instalar pnpm:
   ```yaml
   - name: Install pnpm
     run: corepack enable && corepack prepare pnpm@latest --activate
   
   - name: Install dependencies
     run: pnpm install
   ```

3. **Docker**: Los Dockerfiles ya están configurados con pnpm usando corepack.

4. **Workspace**: Este proyecto es ideal para convertirse en un pnpm workspace en el futuro si quieres gestionar múltiples paquetes (Front, Test, BD/postgres/init) desde la raíz.

---

## 🔧 Troubleshooting

### "pnpm: command not found"
```bash
# Instala pnpm primero
npm install -g pnpm
# o
corepack enable && corepack prepare pnpm@latest --activate
```

### "Cannot find module" después de migrar
```bash
# Limpia e reinstala
rm -rf node_modules
pnpm install
```

### Conflictos con node_modules
```bash
# Limpieza profunda
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### Docker no encuentra pnpm
Los Dockerfiles ya están actualizados con corepack. Si hay problemas:
```dockerfile
RUN corepack enable && corepack prepare pnpm@latest --activate
```

---

## 📚 Recursos

- [Documentación oficial de pnpm](https://pnpm.io/)
- [Migración desde npm](https://pnpm.io/installation#using-npm)
- [pnpm CLI](https://pnpm.io/cli/add)
- [Workspaces con pnpm](https://pnpm.io/workspaces)

---

**¡Migración completada! 🎉**

Ejecuta `pnpm install` en Front, Test y BD/postgres/init para comenzar.
