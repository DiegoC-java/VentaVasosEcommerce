#!/bin/sh
# Script para inicializar la base de datos con Prisma
set -e

echo "🔧 Inicializando Base de Datos con Prisma..."
echo "=============================================="
echo ""

# Esperar a que PostgreSQL esté listo
echo "⏳ Esperando a que PostgreSQL esté disponible..."
attempts=0
max_attempts=30

until PGPASSWORD=postgres_dev_2026 psql -h postgres -U postgres -d vasos_ecommerce -c "SELECT 1" > /dev/null 2>&1; do
  attempts=$((attempts + 1))
  if [ $attempts -ge $max_attempts ]; then
    echo "❌ PostgreSQL no respondió después de $max_attempts intentos"
    exit 1
  fi
  echo "   Intento $attempts/$max_attempts - Esperando PostgreSQL..."
  sleep 2
done

echo "✅ PostgreSQL está listo"
echo ""

cd /app

# Generar cliente de Prisma
echo "⚙️  Generando Prisma Client..."
pnpm exec prisma generate
echo "✅ Cliente generado"
echo ""

# Aplicar migraciones (crear schemas y tablas)
echo "🗄️  Aplicando migraciones a PostgreSQL..."
pnpm exec prisma db push --skip-generate --accept-data-loss
echo "✅ Esquema de BD creado"
echo ""

# Ejecutar seed
echo "🌱 Poblando base de datos con datos iniciales..."
pnpm exec prisma db seed
echo "✅ Datos iniciales insertados"
echo ""

echo "✨ Base de datos inicializada correctamente!"
echo ""
echo "🎉 Prisma está listo para usar"
