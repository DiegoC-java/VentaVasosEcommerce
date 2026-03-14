#!/bin/bash
# Script rápido para iniciar el proyecto completo

echo "🚀 VentaVasosEcommerce - Inicio Rápido"
echo "======================================"
echo ""

# Verificar Docker
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Inicia Docker Desktop primero."
    exit 1
fi

# Verificar .env obligatorio
if [ ! -f .env ]; then
    echo "❌ No existe el archivo .env en la raíz del proyecto."
    echo "   Crea .env con tus variables antes de iniciar contenedores."
    exit 1
fi

# Crear carpetas necesarias
echo "📁 Creando estructura de carpetas..."
mkdir -p BD/postgres/data BD/postgres/pgadmin BD/redis/data BD/backups

# Iniciar servicios
echo ""
echo "🐳 Iniciando contenedores Docker..."
docker-compose up -d

echo ""
echo "⏳ Esperando a que los servicios estén listos..."
sleep 8

# Verificar estado
echo ""
echo "✅ Proyecto iniciado correctamente!"
echo ""
echo "📊 Servicios disponibles:"
echo "  🌐 Frontend:     http://localhost:3000"
echo "  🔌 Backend API:  http://localhost:8080 (cuando esté implementado)"
echo "  🐘 PostgreSQL:   localhost:5432"
echo "  🔴 Redis:        localhost:6379"
echo ""
echo "🛠️  Herramientas opcionales (requiere --profile tools):"
echo "  docker-compose --profile tools up -d"
echo "  📊 PgAdmin:         http://localhost:5050"
echo "  🔍 Redis Commander: http://localhost:8081"
echo ""
echo "📚 Comandos útiles:"
echo "  make help       - Ver todos los comandos disponibles"
echo "  make logs       - Ver logs en tiempo real"
echo "  make stop       - Detener servicios"
echo "  make restart    - Reiniciar servicios"
echo "  make db-check   - Verificar estado de BD"
echo ""
echo "🔐 Credenciales:"
echo "  PostgreSQL: postgres / postgres_dev_2026"
echo "  Redis:      redis_dev_2026"
echo "  PgAdmin:    admin@vasos.cl / admin123"
echo ""
