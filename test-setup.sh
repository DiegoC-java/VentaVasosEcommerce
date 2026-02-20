#!/bin/bash
# Script de prueba rápida del sistema

echo "🚀 Iniciando prueba del sistema VentaVasosEcommerce"
echo "=================================================="
echo ""

# Verificar Docker
echo "1️⃣ Verificando Docker..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado"
    exit 1
fi
echo "✅ Docker disponible"
echo ""

# Validar docker-compose.yml
echo "2️⃣ Validando configuración..."
if docker compose config > /dev/null 2>&1; then
    echo "✅ docker-compose.yml válido"
else
    echo "❌ docker-compose.yml tiene errores"
    exit 1
fi
echo ""

# Verificar archivos críticos
echo "3️⃣ Verificando archivos de Prisma..."
if [ -f "Front/prisma/schema.prisma" ] && [ -f "Front/prisma/seed.ts" ]; then
    echo "✅ Archivos de Prisma presentes"
else
    echo "❌ Faltan archivos de Prisma"
    exit 1
fi
echo ""

# Verificar package.json
echo "4️⃣ Verificando package.json..."
if grep -q '"prisma":' Front/package.json && grep -q 'ts-node' Front/package.json; then
    echo "✅ package.json configurado correctamente"
else
    echo "❌ package.json falta configuración"
    exit 1
fi
echo ""

echo "=================================================="
echo "✅ Todas las verificaciones pasaron!"
echo ""
echo "🎉 El sistema está listo para iniciar con:"
echo ""
echo "   docker compose build"
echo "   docker compose up -d"
echo ""
echo "=================================================="
