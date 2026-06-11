#!/bin/bash
# Script para iniciar las bases de datos fácilmente

echo "🚀 Iniciando bases de datos chakanaglass..."
echo ""

cd "$(dirname "$0")/.."

# Verificar si Docker está corriendo
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Inicia Docker Desktop primero."
    exit 1
fi

# Iniciar contenedores
echo "📦 Levantando contenedores con docker-compose..."
docker-compose up -d

echo ""
echo "⏳ Esperando a que las bases de datos estén listas..."
sleep 5

# Verificar PostgreSQL
echo -n "🐘 PostgreSQL: "
if docker exec vasos-postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo "✅ LISTO"
else
    echo "⚠️  Iniciando..."
fi

# Verificar Redis
echo -n "🔴 Redis: "
if docker exec vasos-redis redis-cli -a redis_dev_2026 --no-auth-warning ping > /dev/null 2>&1; then
    echo "✅ LISTO"
else
    echo "⚠️  Iniciando..."
fi

echo ""
echo "🎉 Bases de datos iniciadas correctamente"
echo ""
echo "📊 Servicios disponibles:"
echo "  🐘 PostgreSQL:     localhost:5432"
echo "  🔴 Redis:          localhost:6379"
echo "  🖥️  PgAdmin:        http://localhost:5050"
echo "  🎨 Redis Commander: http://localhost:8081"
echo ""
echo "📚 Credenciales:"
echo "  PostgreSQL: postgres / postgres_dev_2026"
echo "  Redis: redis_dev_2026"
echo "  PgAdmin: admin@chakanaglass.cl / admin123"
echo ""
echo "📋 Comandos útiles:"
echo "  Ver logs:      docker-compose logs -f"
echo "  Detener:       docker-compose down"
echo "  Reiniciar:     docker-compose restart"
echo "  Ver estado:    docker-compose ps"
