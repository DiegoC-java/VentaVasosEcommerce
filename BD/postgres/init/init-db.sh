#!/bin/sh
# Script para inicializar la base de datos con Prisma
set -e

echo "🔧 Inicializando Base de Datos con Prisma..."
echo "=============================================="
echo ""

# Esperar a que PostgreSQL esté listo
echo "⏳ Esperando a que PostgreSQL esté disponible..."
until pg_isready -h postgres -U postgres -d vasos_ecommerce > /dev/null 2>&1; do
  echo "   PostgreSQL no está listo, esperando..."
  sleep 2
done
echo "✅ PostgreSQL está listo"
echo ""

cd /app

# Generar cliente de Prisma
echo "⚙️  Generando Prisma Client..."
npx prisma generate
echo "✅ Cliente generado"
echo ""

# Aplicar migraciones (crear schemas y tablas)
echo "🗄️  Aplicando migraciones a PostgreSQL..."
npx prisma db push --skip-generate --accept-data-loss
echo "✅ Esquema de BD creado"
echo ""

# Ejecutar seed
echo "🌱 Poblando base de datos con datos iniciales..."
npx prisma db seed
echo "✅ Datos iniciales insertados"
echo ""

echo "✨ Base de datos inicializada correctamente!"
echo ""
echo "🎉 Prisma está listo para usar"
