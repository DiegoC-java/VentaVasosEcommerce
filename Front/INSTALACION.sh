#!/bin/bash

# ============================================
# Script de instalación rápida
# Vasos Copiapó E-commerce
# ============================================

set -e

echo "🚀 Iniciando instalación de Vasos Copiapó..."
echo ""

cd "$(dirname "$0")"

# 1. Instalar dependencias
echo "📦 Instalando dependencias pnpm..."
pnpm install

# 2. Iniciar servicios Docker
echo ""
echo "🐳 Iniciando Docker Compose (PostgreSQL + Redis)..."
docker-compose up -d

# Esperar a que PostgreSQL esté listo
echo "⏳ Esperando a PostgreSQL..."
sleep 3

# 3. Crear base de datos
echo ""
echo "🗄️  Creando base de datos..."
pnpm exec prisma migrate dev --name init

# 4. Generar cliente Prisma
echo ""
echo "✨ Generando cliente Prisma..."
pnpm exec prisma generate

# 5. Resumen
echo ""
echo "✅ ¡Instalación completada!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Para iniciar el servidor, ejecuta:"
echo ""
echo "  pnpm run dev"
echo ""
echo "Luego abre: http://localhost:3000"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📝 Usuarios de prueba (crea los tuya primero):"
echo "  - Login: http://localhost:3000/login"
echo "  - Register: http://localhost:3000/register"
echo ""
echo "📊 Explorar BD:"
echo "  pnpm exec prisma studio"
echo ""
