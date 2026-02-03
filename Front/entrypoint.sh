#!/bin/sh
set -e

echo "Esperando a que PostgreSQL esté listo..."
until pg_isready -h $DB_HOST -U $DB_USER -d $DB_NAME 2>/dev/null; do
  echo "PostgreSQL no está listo, esperando..."
  sleep 1
done

echo "PostgreSQL está listo!"

echo "Ejecutando migraciones de Prisma..."
npx prisma db push || true

echo "Iniciando aplicación..."
exec npm start
