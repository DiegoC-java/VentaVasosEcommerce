#!/bin/bash
# Script de verificación rápida antes del build

echo "🔍 Verificando configuración antes del build..."
echo ""

# 1. Verificar docker-compose.yml
echo "1️⃣ Validando docker-compose.yml..."
if docker compose config > /dev/null 2>&1; then
    echo "✅ docker-compose.yml válido"
else
    echo "❌ docker-compose.yml tiene errores"
    exit 1
fi

# 2. Verificar que existe el schema de Prisma
echo "2️⃣ Verificando schema de Prisma..."
if [ -f "BD/postgres/init/schema.prisma" ]; then
    echo "✅ schema.prisma encontrado en BD/postgres/init/"
else
    echo "❌ No se encontró BD/postgres/init/schema.prisma"
    exit 1
fi

# 3. Verificar archivos de configuración
echo "3️⃣ Verificando archivos de configuración..."
if [ -f "BD/postgres/config/postgresql.conf" ] && [ -f "BD/redis/config/redis.conf" ]; then
    echo "✅ Archivos de configuración encontrados"
else
    echo "❌ Faltan archivos de configuración"
    exit 1
fi

# 4. Verificar package.json del Frontend
echo "4️⃣ Verificando package.json del Frontend..."
if python3 -m json.tool Front/package.json > /dev/null 2>&1; then
    echo "✅ package.json válido"
else
    echo "❌ package.json tiene errores de sintaxis"
    exit 1
fi

# 5. Verificar Dockerfile del Frontend
echo "5️⃣ Verificando Dockerfile del Frontend..."
if [ -f "Front/Dockerfile" ]; then
    echo "✅ Dockerfile encontrado"
else
    echo "❌ No se encontró Front/Dockerfile"
    exit 1
fi

# 6. Verificar .dockerignore
echo "6️⃣ Verificando .dockerignore..."
if [ -f ".dockerignore" ]; then
    echo "✅ .dockerignore encontrado"
else
    echo "⚠️  .dockerignore no encontrado (recomendado)"
fi

echo ""
echo "=================================================="
echo "✅ Todas las verificaciones pasaron!"
echo ""
echo "🚀 Listo para ejecutar:"
echo "   docker compose build"
echo "   docker compose up -d"
echo "=================================================="
