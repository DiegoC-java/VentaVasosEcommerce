#!/bin/sh
set -e

echo "========================================"
echo "Iniciando aplicación Vasos Copiapó"
echo "========================================"
echo ""

echo "Variables de entorno:"
echo "DB_HOST: $DB_HOST"
echo "DB_USER: $DB_USER"
echo "DB_NAME: $DB_NAME"
echo ""

echo "Esperando a que PostgreSQL esté listo..."
echo "Intentando conectar a: $DB_HOST:5432"
echo ""

attempts=0
max_attempts=30

until pg_isready -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -t 5 2>/dev/null; do
  attempts=$((attempts + 1))
  if [ $attempts -ge $max_attempts ]; then
    echo "❌ PostgreSQL no respondió después de $max_attempts intentos"
    exit 1
  fi
  echo "⏳ Intento $attempts/$max_attempts - PostgreSQL no está listo aún..."
  sleep 2
done

echo "✅ PostgreSQL está listo!"
echo ""

echo "Ejecutando migraciones de Prisma..."
npx prisma migrate deploy || npx prisma db push --skip-generate || true

echo ""
echo "✅ Setup completado!"
echo "Iniciando aplicación en puerto 3000..."
echo "========================================"
echo ""

# Si .next no existe, compilar primero
if [ ! -d ".next" ]; then
  echo "Compilando Next.js en primer tiempo..."
  npm run build
fi

exec npm start

