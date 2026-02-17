#!/bin/bash
# Script para verificar el estado de las bases de datos

echo "🔍 Verificando estado de las bases de datos..."
echo ""

# Verificar si los contenedores están corriendo
if ! docker ps | grep -q vasos-postgres; then
    POSTGRES_STATUS="❌ DETENIDO"
else
    POSTGRES_STATUS="✅ CORRIENDO"
fi

if ! docker ps | grep -q vasos-redis; then
    REDIS_STATUS="❌ DETENIDO"
else
    REDIS_STATUS="✅ CORRIENDO"
fi

echo "📊 Estado de servicios:"
echo "  🐘 PostgreSQL: $POSTGRES_STATUS"
echo "  🔴 Redis:      $REDIS_STATUS"
echo ""

# Si están corriendo, mostrar más info
if docker ps | grep -q vasos-postgres; then
    echo "🐘 PostgreSQL Info:"
    docker exec vasos-postgres psql -U postgres -d vasos_ecommerce -c "
        SELECT 
            schemaname, 
            tablename, 
            pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
        FROM pg_tables 
        WHERE schemaname IN ('catalog', 'orders', 'logistics', 'users')
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;" 2>/dev/null
    echo ""
fi

if docker ps | grep -q vasos-redis; then
    echo "🔴 Redis Info:"
    docker exec vasos-redis redis-cli -a redis_dev_2026 --no-auth-warning INFO stats | grep -E "total_connections_received|total_commands_processed|keyspace" 2>/dev/null
    echo ""
    echo "Keys en Redis:"
    docker exec vasos-redis redis-cli -a redis_dev_2026 --no-auth-warning DBSIZE 2>/dev/null
    echo ""
fi

echo "📋 Contenedores Docker:"
docker-compose ps
