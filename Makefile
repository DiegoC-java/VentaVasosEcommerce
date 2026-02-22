# Makefile - VentaVasosEcommerce
# Comandos rápidos para desarrollo

.PHONY: help install start stop restart logs clean reset db-migrate db-seed test

# Colores para output
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

help: ## Mostrar ayuda
	@echo ""
	@echo "$(BLUE)VentaVasosEcommerce - Comandos disponibles:$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}'
	@echo ""

install: ## Instalar dependencias
	@echo "$(BLUE)📦 Instalando dependencias...$(NC)"
	cd Front && pnpm install
	@echo "$(GREEN)✅ Dependencias instaladas$(NC)"

start: ## Iniciar todos los servicios
	@echo "$(BLUE)🚀 Iniciando servicios...$(NC)"
	docker-compose up -d
	@echo "$(GREEN)✅ Servicios iniciados$(NC)"
	@$(MAKE) status

start-tools: ## Iniciar con herramientas (PgAdmin + Redis Commander)
	@echo "$(BLUE)🚀 Iniciando servicios + herramientas...$(NC)"
	docker-compose --profile tools up -d
	@echo "$(GREEN)✅ Servicios y herramientas iniciados$(NC)"
	@$(MAKE) status

stop: ## Detener todos los servicios
	@echo "$(YELLOW)🛑 Deteniendo servicios...$(NC)"
	docker-compose down
	@echo "$(GREEN)✅ Servicios detenidos$(NC)"

restart: stop start ## Reiniciar todos los servicios

logs: ## Ver logs de todos los servicios
	docker-compose logs -f

logs-postgres: ## Ver logs de PostgreSQL
	docker-compose logs -f postgres

logs-redis: ## Ver logs de Redis
	docker-compose logs -f redis

logs-frontend: ## Ver logs del Frontend
	docker-compose logs -f frontend

status: ## Ver estado de los servicios
	@echo ""
	@echo "$(BLUE)📊 Estado de servicios:$(NC)"
	@docker-compose ps
	@echo ""
	@echo "$(BLUE)🌐 URLs disponibles:$(NC)"
	@echo "  Frontend:        $(GREEN)http://localhost:3000$(NC)"
	@echo "  Backend API:     $(GREEN)http://localhost:8080$(NC) (cuando esté listo)"
	@echo "  PgAdmin:         $(GREEN)http://localhost:5050$(NC) (con --profile tools)"
	@echo "  Redis Commander: $(GREEN)http://localhost:8081$(NC) (con --profile tools)"
	@echo ""

clean: ## Limpiar contenedores y volúmenes
	@echo "$(RED)⚠️  Esto eliminará contenedores y volúmenes$(NC)"
	@read -p "¿Continuar? [y/N] " -n 1 -r; \
	echo ""; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v; \
		echo "$(GREEN)✅ Limpieza completada$(NC)"; \
	else \
		echo "$(YELLOW)❌ Cancelado$(NC)"; \
	fi

reset: ## Resetear base de datos (¡CUIDADO!)
	@echo "$(RED)⚠️  Esto eliminará TODOS los datos$(NC)"
	@read -p "¿Estás seguro? Escribe 'SI': " confirm; \
	if [ "$$confirm" = "SI" ]; then \
		bash ./BD/scripts/reset-db.sh; \
	else \
		echo "$(YELLOW)❌ Cancelado$(NC)"; \
	fi

db-migrate: ## Ejecutar migraciones de Prisma
	@echo "$(BLUE)🔄 Ejecutando migraciones...$(NC)"
	cd Front && pnpm exec prisma migrate deploy
	@echo "$(GREEN)✅ Migraciones completadas$(NC)"

db-seed: ## Cargar datos de ejemplo
	@echo "$(BLUE)🌱 Cargando datos de ejemplo...$(NC)"
	docker exec vasos-postgres psql -U postgres -d vasos_ecommerce -f /docker-entrypoint-initdb.d/02-seed-data.sql
	bash ./BD/redis/init-redis.sh
	@echo "$(GREEN)✅ Datos cargados$(NC)"

db-backup: ## Crear backup de PostgreSQL
	@echo "$(BLUE)💾 Creando backup...$(NC)"
	bash ./BD/scripts/backup-postgres.sh

db-check: ## Verificar estado de las bases de datos
	bash ./BD/scripts/check-db.sh

test: ## Ejecutar tests
	@echo "$(BLUE)🧪 Ejecutando tests...$(NC)"
	cd Test && pnpm test

test-e2e: ## Ejecutar tests E2E
	@echo "$(BLUE)🧪 Ejecutando tests E2E...$(NC)"
	cd Test && pnpm run test:e2e

dev-frontend: ## Desarrollo frontend (sin Docker)
	cd Front && pnpm run dev

dev-backend: ## Desarrollo backend Go (sin Docker)
	cd Backend-Go && go run cmd/server/main.go

build: ## Construir imágenes Docker
	@echo "$(BLUE)🏗️  Construyendo imágenes...$(NC)"
	docker-compose build
	@echo "$(GREEN)✅ Imágenes construidas$(NC)"

shell-postgres: ## Abrir shell de PostgreSQL
	docker exec -it vasos-postgres psql -U postgres -d vasos_ecommerce

shell-redis: ## Abrir shell de Redis
	docker exec -it vasos-redis redis-cli -a redis_dev_2026

shell-frontend: ## Abrir shell del contenedor frontend
	docker exec -it vasos-frontend sh

# Default target
.DEFAULT_GOAL := help
