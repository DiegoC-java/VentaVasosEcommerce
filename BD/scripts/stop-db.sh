#!/bin/bash
# Script para detener las bases de datos

echo "🛑 Deteniendo bases de datos VentaVasosEcommerce..."

cd "$(dirname "$0")/.."

docker-compose down

echo ""
echo "✅ Bases de datos detenidas correctamente"
echo "💡 Los datos persisten en ./postgres/data y ./redis/data"
echo ""
echo "Para eliminar TODOS los datos (¡CUIDADO!):"
echo "  docker-compose down -v"
