#!/bin/bash
# Script para aplicar migraciones SQL manualmente
# Uso: ./apply-migrations.sh

set -e

echo "🗄️  Aplicando migraciones SQL..."
echo "========================================"

DB_HOST=${POSTGRES_HOST:-localhost}
DB_PORT=${POSTGRES_PORT:-5432}
DB_NAME=${POSTGRES_DB:-vasos_ecommerce}
DB_USER=${POSTGRES_USER:-postgres}

MIGRATIONS_DIR="./BD/postgres/migrations"

# Verificar que PostgreSQL esté corriendo
if ! docker ps | grep -q vasos-postgres; then
  echo "❌ PostgreSQL no está corriendo. Ejecuta: docker compose up -d postgres"
  exit 1
fi

echo "📂 Buscando migraciones en: $MIGRATIONS_DIR"
echo ""

# Aplicar cada migración en orden
for migration in "$MIGRATIONS_DIR"/*.sql; do
  if [ -f "$migration" ]; then
    filename=$(basename "$migration")
    echo "📝 Aplicando: $filename"
    
    docker exec -i vasos-postgres psql -U "$DB_USER" -d "$DB_NAME" < "$migration"
    
    if [ $? -eq 0 ]; then
      echo "✅ $filename aplicada exitosamente"
    else
      echo "❌ Error aplicando $filename"
      exit 1
    fi
    echo ""
  fi
done

echo "✨ Todas las migraciones aplicadas correctamente!"
echo ""
echo "🔍 Verificar tablas creadas:"
echo "docker exec -it vasos-postgres psql -U postgres -d vasos_ecommerce -c '\dt'"
