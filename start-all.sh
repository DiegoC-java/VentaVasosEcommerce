#!/bin/bash

# Script para iniciar todo el stack de VentaVasos correctamente
# BD → Servicios Backend → Frontend

set -e  # Exit on error

echo "🚀 Iniciando VentaVasos E-commerce Stack"
echo "========================================"
echo ""

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Función para verificar salud de servicios
check_health() {
  local service=$1
  local url=$2
  local max_attempts=30
  local attempt=0

  echo -n "⏳ Esperando a que $service esté listo..."
  
  while [ $attempt -lt $max_attempts ]; do
    if curl -sf "$url" > /dev/null 2>&1; then
      echo -e " ${GREEN}✓${NC}"
      return 0
    fi
    attempt=$((attempt + 1))
    echo -n "."
    sleep 2
  done
  
  echo -e " ${RED}✗ Timeout${NC}"
  return 1
}

# 1. Verificar que Docker esté corriendo
echo "🐳 Verificando Docker..."
if ! docker info > /dev/null 2>&1; then
  echo -e "${RED}✗ Docker no está corriendo. Inicia Docker y vuelve a intentar.${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Docker está corriendo${NC}"
echo ""

# 2. Levantar bases de datos primero
echo "📊 Iniciando bases de datos (PostgreSQL + Redis)..."
docker-compose up -d postgres redis

# Esperar a que las BDs estén listas
check_health "PostgreSQL" "http://localhost:5432" || exit 1
check_health "Redis" "http://localhost:6379" || exit 1

echo -e "${GREEN}✓ Bases de datos listas${NC}"
echo ""

# 3. Levantar microservicios backend
echo "⚙️  Iniciando microservicios backend..."
docker-compose up -d catalog-service order-service tracking-service notification-service

# Esperar a que los servicios estén listos
sleep 5
check_health "Catalog Service" "http://localhost:8081/health" || exit 1
check_health "Order Service" "http://localhost:8082/health" || exit 1
check_health "Tracking Service" "http://localhost:8083/health" || exit 1
check_health "Notification Service" "http://localhost:8084/health" || exit 1

echo -e "${GREEN}✓ Microservicios listos${NC}"
echo ""

# 4. Levantar API Gateway
echo "🚪 Iniciando API Gateway..."
docker-compose up -d api-gateway

sleep 3
check_health "API Gateway" "http://localhost:8080/health" || exit 1

echo -e "${GREEN}✓ API Gateway listo${NC}"
echo ""

# 5. Levantar frontend
echo "🎨 Iniciando frontend Next.js..."
docker-compose up -d frontend

sleep 5
check_health "Frontend" "http://localhost:3000" || exit 1

echo -e "${GREEN}✓ Frontend listo${NC}"
echo ""

# 6. Resumen
echo "========================================"
echo -e "${GREEN}✨ Stack completo iniciado exitosamente ✨${NC}"
echo "========================================"
echo ""
echo "📍 Servicios disponibles:"
echo "   • Frontend:              http://localhost:3000"
echo "   • API Gateway:           http://localhost:8080"
echo "   • Catalog Service:       http://localhost:8081"
echo "   • Order Service:         http://localhost:8082"
echo "   • Tracking Service:      http://localhost:8083 (+ WebSocket)"
echo "   • Notification Service:  http://localhost:8084"
echo "   • PostgreSQL:            localhost:5432"
echo "   • Redis:                 localhost:6379"
echo ""
echo "🛠️  Herramientas (opcional con --profile tools):"
echo "   • PgAdmin:               http://localhost:5050"
echo "   • Redis Commander:       http://localhost:8085"
echo ""
echo "📝 Ver logs:"
echo "   docker-compose logs -f"
echo ""
echo "🛑 Detener todo:"
echo "   docker-compose down"
echo ""
echo -e "${YELLOW}💡 Tip: Usa 'docker-compose ps' para ver el estado de los servicios${NC}"
