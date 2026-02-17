#!/bin/bash
# Script para inicializar Redis con datos de ejemplo
# Uso: bash init-redis.sh

echo "🚀 Inicializando Redis con datos de ejemplo..."

# Esperar a que Redis esté listo
sleep 2

# Conectar a Redis (ajustar password si es necesario)
REDIS_PASSWORD="redis_dev_2026"

# Función helper
redis_cmd() {
    docker exec vasos-redis redis-cli -a "$REDIS_PASSWORD" --no-auth-warning "$@"
}

# 1. Productos en cache (TTL 1 hora = 3600 segundos)
echo "📦 Cacheando productos..."
redis_cmd SET "product:1:base_price" "2990" EX 3600
redis_cmd SET "product:2:base_price" "1990" EX 3600
redis_cmd SET "product:3:base_price" "4990" EX 3600
redis_cmd SET "product:4:base_price" "8990" EX 3600

# 2. Detalles de producto (JSON string)
redis_cmd SET "product:1:details" '{"id":1,"name":"Vaso Vidrio Clásico 250ml","stock":1000}' EX 3600

# 3. Sesiones de usuario (TTL 1 día = 86400 segundos)
echo "👤 Creando sesiones de ejemplo..."
redis_cmd SET "session:user:3" '{"userId":3,"email":"cliente@example.com","role":"CUSTOMER"}' EX 86400

# 4. Contadores
echo "📊 Inicializando contadores..."
redis_cmd SET "stats:total_orders" "3"
redis_cmd SET "stats:active_drivers" "3"

# 5. Rate limiting (ejemplo: 100 requests/minuto)
redis_cmd SET "ratelimit:ip:127.0.0.1" "0" EX 60

# 6. Pub/Sub channels (solo para testing)
echo "📡 Canales Pub/Sub disponibles:"
echo "  - tracking:shipment:*"
echo "  - notifications:user:*"
echo "  - orders:created"

# 7. Sets para tracking activo
redis_cmd SADD "active:shipments" "TRACK-20260217-002"
redis_cmd SADD "active:drivers" "2" "3"

# 8. Sorted Sets para rankings
redis_cmd ZADD "products:popular" 45 "1" 67 "4" 23 "5"

# 9. Hashes para configuración
redis_cmd HSET "config:app" "max_cart_items" "50"
redis_cmd HSET "config:app" "session_timeout" "3600"
redis_cmd HSET "config:app" "enable_tracking" "true"

# 10. Lists para queues
redis_cmd LPUSH "queue:emails" '{"to":"cliente@example.com","template":"order_confirmation"}'
redis_cmd LPUSH "queue:notifications" '{"userId":3,"message":"Tu pedido está en camino"}'

echo "✅ Redis inicializado correctamente"
echo ""
echo "📋 Comandos útiles:"
echo "  - Ver todas las keys: docker exec vasos-redis redis-cli -a $REDIS_PASSWORD KEYS '*'"
echo "  - Monitor en tiempo real: docker exec vasos-redis redis-cli -a $REDIS_PASSWORD MONITOR"
echo "  - Estadísticas: docker exec vasos-redis redis-cli -a $REDIS_PASSWORD INFO"
echo "  - Limpiar todo: docker exec vasos-redis redis-cli -a $REDIS_PASSWORD FLUSHALL"
