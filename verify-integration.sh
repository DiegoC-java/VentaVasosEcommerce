#!/bin/bash

# Script de verificación de integración completa
# Prueba que BD → Servicios → Frontend estén correctamente vinculados

echo "🧪 Verificando integración BD → Servicios → Frontend"
echo "===================================================="
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

ERRORS=0

# Función para verificar endpoint
check_endpoint() {
  local name=$1
  local url=$2
  local expected_status=${3:-200}
  
  echo -n "Verificando $name... "
  
  response=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null)
  
  if [ "$response" -eq "$expected_status" ]; then
    echo -e "${GREEN}✓${NC} (HTTP $response)"
  else
    echo -e "${RED}✗${NC} (HTTP $response, esperado $expected_status)"
    ERRORS=$((ERRORS + 1))
  fi
}

# 1. Verificar bases de datos
echo "📊 Bases de Datos"
echo "-----------------"

# PostgreSQL
if pg_isready -h localhost -p 5432 -U postgres > /dev/null 2>&1; then
  echo -e "PostgreSQL: ${GREEN}✓${NC}"
else
  echo -e "PostgreSQL: ${RED}✗${NC}"
  ERRORS=$((ERRORS + 1))
fi

# Redis
if redis-cli -h localhost -p 6379 -a redis_dev_2026 ping > /dev/null 2>&1; then
  echo -e "Redis: ${GREEN}✓${NC}"
else
  echo -e "Redis: ${RED}✗${NC}"
  ERRORS=$((ERRORS + 1))
fi

echo ""

# 2. Verificar microservicios
echo "⚙️  Microservicios Backend"
echo "-------------------------"

check_endpoint "Catalog Service (/health)" "http://localhost:8081/health"
check_endpoint "Catalog Service (/ready)" "http://localhost:8081/ready"
check_endpoint "Order Service (/health)" "http://localhost:8082/health"
check_endpoint "Order Service (/ready)" "http://localhost:8082/ready"
check_endpoint "Tracking Service (/health)" "http://localhost:8083/health"
check_endpoint "Tracking Service (/ready)" "http://localhost:8083/ready"
check_endpoint "Notification Service (/health)" "http://localhost:8084/health"
check_endpoint "Notification Service (/ready)" "http://localhost:8084/ready"

echo ""

# 3. Verificar API Gateway
echo "🚪 API Gateway"
echo "--------------"

check_endpoint "Gateway /health" "http://localhost:8080/health"
check_endpoint "Gateway /ready" "http://localhost:8080/ready"

# Probar proxy a catalog
check_endpoint "Gateway → Catalog (productos)" "http://localhost:8080/api/v1/products"

echo ""

# 4. Verificar Frontend
echo "🎨 Frontend Next.js"
echo "-------------------"

check_endpoint "Frontend Home" "http://localhost:3000"

echo ""

# 5. Verificar integración completa (flujo end-to-end)
echo "🔗 Integración Completa"
echo "-----------------------"

echo -n "Obtener productos desde frontend → API Gateway → Catalog... "
products=$(curl -s "http://localhost:8080/api/v1/products" | jq -r '.success' 2>/dev/null)

if [ "$products" == "true" ]; then
  echo -e "${GREEN}✓${NC}"
else
  echo -e "${RED}✗${NC}"
  ERRORS=$((ERRORS + 1))
fi

echo ""

# 6. Verificar datos de prueba
echo "📦 Datos de Prueba"
echo "------------------"

echo -n "Verificar productos en BD... "
product_count=$(docker exec vasos-postgres psql -U postgres -d vasos_ecommerce -t -c "SELECT COUNT(*) FROM catalog.products;" 2>/dev/null | tr -d ' ')

if [ "$product_count" -gt 0 ]; then
  echo -e "${GREEN}✓${NC} ($product_count productos)"
else
  echo -e "${YELLOW}⚠${NC} (0 productos - ejecuta seed data)"
  ERRORS=$((ERRORS + 1))
fi

echo -n "Verificar usuarios en BD... "
user_count=$(docker exec vasos-postgres psql -U postgres -d vasos_ecommerce -t -c "SELECT COUNT(*) FROM users.users;" 2>/dev/null | tr -d ' ')

if [ "$user_count" -gt 0 ]; then
  echo -e "${GREEN}✓${NC} ($user_count usuarios)"
else
  echo -e "${YELLOW}⚠${NC} (0 usuarios - ejecuta seed data)"
fi

echo ""

# Resumen
echo "===================================================="
if [ $ERRORS -eq 0 ]; then
  echo -e "${GREEN}✨ Todas las verificaciones pasaron exitosamente ✨${NC}"
  echo ""
  echo "✅ BD → Servicios → Frontend están correctamente integrados"
  exit 0
else
  echo -e "${RED}❌ Se encontraron $ERRORS errores${NC}"
  echo ""
  echo "Soluciones comunes:"
  echo "  1. Verifica que todos los servicios estén corriendo: docker-compose ps"
  echo "  2. Revisa logs: docker-compose logs -f"
  echo "  3. Reinicia servicios: docker-compose restart"
  echo "  4. Re-ejecuta seed data: docker exec vasos-postgres psql -U postgres -d vasos_ecommerce -f /docker-entrypoint-initdb.d/02-seed-data.sql"
  exit 1
fi
