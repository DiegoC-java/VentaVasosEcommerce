#!/bin/bash
# Script para resetear completamente las bases de datos
# ¡CUIDADO! Esto elimina TODOS los datos

echo "⚠️  ADVERTENCIA: Esto eliminará TODOS los datos de las bases de datos"
echo ""
read -p "¿Estás seguro? (escribe 'SI' para confirmar): " confirm

if [ "$confirm" != "SI" ]; then
    echo "❌ Operación cancelada"
    exit 0
fi

echo ""
echo "🗑️  Deteniendo contenedores y eliminando volúmenes..."

cd "$(dirname "$0")/.."

docker-compose down -v

echo "🧹 Limpiando datos locales..."
rm -rf postgres/data/*
rm -rf redis/data/*
rm -rf postgres/pgadmin/*

echo "🔄 Recreando carpetas..."
mkdir -p postgres/data postgres/pgadmin redis/data

echo "🚀 Iniciando bases de datos frescas..."
docker-compose up -d

echo "⏳ Esperando inicialización..."
sleep 10

echo ""
echo "✅ Bases de datos reseteadas correctamente"
echo "📦 Se han cargado los datos de ejemplo desde init scripts"
echo ""
echo "Para verificar:"
echo "  docker-compose logs postgres"
echo "  docker-compose logs redis"
