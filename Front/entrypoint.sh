#!/bin/sh
set -e

echo "========================================"
echo "Iniciando aplicación Vasos Copiapó"
echo "========================================"
echo ""

echo "Variables de entorno:"
echo "API_URL: $API_URL"
echo "NEXT_PUBLIC_API_URL: $NEXT_PUBLIC_API_URL"
echo ""

echo "Esperando a que API Gateway esté listo..."
echo "Intentando conectar a: api-gateway:8080"
echo ""

attempts=0
max_attempts=30

# Verificar que el API Gateway esté disponible
until nc -z api-gateway 8080 2>/dev/null; do
  attempts=$((attempts + 1))
  if [ $attempts -ge $max_attempts ]; then
    echo "❌ API Gateway no respondió después de $max_attempts intentos"
    echo "Continuando de todas formas..."
    break
  fi
  echo "⏳ Intento $attempts/$max_attempts - API Gateway no está listo aún..."
  sleep 2
done

echo "✅ API Gateway está listo!"
echo ""
echo "✅ Iniciando aplicación en puerto 3000..."
echo "========================================"
echo ""

# Iniciar Next.js
exec pnpm start

