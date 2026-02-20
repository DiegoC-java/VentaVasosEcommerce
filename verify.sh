#!/bin/bash
# Script de verificación del proyecto

echo "🔍 Verificando configuración del proyecto..."
echo ""

ERRORS=0

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado"
    ERRORS=$((ERRORS+1))
else
    echo "✅ Docker instalado: $(docker --version)"
fi

# Verificar Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose no está instalado"
    ERRORS=$((ERRORS+1))
else
    echo "✅ Docker Compose instalado: $(docker-compose --version)"
fi

# Verificar Make (opcional)
if command -v make &> /dev/null; then
    echo "✅ Make instalado: $(make --version | head -n1)"
else
    echo "⚠️  Make no instalado (opcional)"
fi

# Verificar Node (opcional, para desarrollo sin Docker)
if command -v node &> /dev/null; then
    echo "✅ Node.js instalado: $(node --version)"
else
    echo "⚠️  Node.js no instalado (opcional para desarrollo local)"
fi

# Verificar estructura de carpetas
echo ""
echo "📁 Verificando estructura de carpetas..."

REQUIRED_DIRS=(
    "BD/postgres/init"
    "BD/postgres/config"
    "BD/postgres/data"
    "BD/redis/config"
    "BD/redis/data"
    "BD/scripts"
    "Front/src"
    "Front/prisma"
    "Test"
)

for dir in "${REQUIRED_DIRS[@]}"; do
    if [ -d "$dir" ]; then
        echo "✅ $dir"
    else
        echo "❌ $dir (falta)"
        ERRORS=$((ERRORS+1))
    fi
done

# Verificar archivos críticos
echo ""
echo "📄 Verificando archivos críticos..."

REQUIRED_FILES=(
    "docker-compose.yml"
    ".env.example"
    "Makefile"
    "start.sh"
    "DOC.md"
    "README.md"
    "QUICKSTART.md"
    "BD/docker-compose.yml"
    "BD/postgres/config/postgresql.conf"
    "BD/redis/config/redis.conf"
    "Front/Dockerfile"
    "Front/package.json"
    "Front/prisma/schema.prisma"
    "Front/prisma/seed.ts"
    "Front/entrypoint.sh"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ $file (falta)"
        ERRORS=$((ERRORS+1))
    fi
done

# Verificar permisos de scripts
echo ""
echo "🔒 Verificando permisos de scripts..."

SCRIPTS=(
    "start.sh"
    "BD/scripts/start-db.sh"
    "BD/scripts/stop-db.sh"
    "BD/scripts/reset-db.sh"
    "BD/scripts/check-db.sh"
    "BD/scripts/backup-postgres.sh"
    "BD/redis/init-redis.sh"
)

for script in "${SCRIPTS[@]}"; do
    if [ -x "$script" ]; then
        echo "✅ $script (ejecutable)"
    else
        echo "⚠️  $script (no ejecutable)"
        chmod +x "$script" 2>/dev/null && echo "   → Permisos aplicados"
    fi
done

# Verificar archivo .env
echo ""
if [ -f ".env" ]; then
    echo "✅ Archivo .env existe"
else
    echo "⚠️  Archivo .env no existe"
    echo "   Recomendación: cp .env.example .env"
fi

# Resumen
echo ""
echo "=============================="
if [ $ERRORS -eq 0 ]; then
    echo "✅ Verificación completada sin errores"
    echo "💡 Todo listo para ejecutar: ./start.sh"
else
    echo "❌ Encontrados $ERRORS errores"
    echo "💡 Revisa los mensajes arriba para corregir"
fi
echo "=============================="
echo ""
