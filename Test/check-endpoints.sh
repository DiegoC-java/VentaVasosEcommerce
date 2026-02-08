#!/bin/bash

# Script para verificar que todos los endpoints están respondiendo correctamente

BASE_URL="${BASE_URL:-http://localhost:3000}"
TIMEOUT=10

echo "🔍 Verificando endpoints del e-commerce"
echo "Base URL: $BASE_URL"
echo "Timeout: ${TIMEOUT}s"
echo ""

# Arrays con las páginas a testear
declare -a PAGES=(
    "/"
    "/shop"
    "/productos/1"
    "/carrito"
    "/login"
    "/register"
)

declare -a PAGE_NAMES=(
    "Página de Inicio"
    "Tienda"
    "Detalle de Producto"
    "Carrito"
    "Login"
    "Registro"
)

PASSED=0
FAILED=0

# Función para testear una página
test_page() {
    local url=$1
    local name=$2
    
    echo -n "Testing: $name... "
    
    # Usar curl para obtener status code
    http_code=$(curl -s -o /dev/null -w "%{http_code}" -m $TIMEOUT "$BASE_URL$url")
    response_time=$(curl -s -o /dev/null -w "%{time_total}" -m $TIMEOUT "$BASE_URL$url")
    
    if [ "$http_code" = "200" ]; then
        echo "✅ OK (${response_time}s)"
        ((PASSED++))
    else
        echo "❌ FAILED (HTTP $http_code)"
        ((FAILED++))
    fi
}

# Ejecutar pruebas
for i in "${!PAGES[@]}"; do
    test_page "${PAGES[$i]}" "${PAGE_NAMES[$i]}"
done

echo ""
echo "========================================"
echo "📊 RESUMEN"
echo "========================================"
echo "✅ Pasadas: $PASSED"
echo "❌ Fallidas: $FAILED"
echo "Total: $((PASSED + FAILED))"
echo ""

if [ $FAILED -eq 0 ]; then
    echo "✨ ¡Todas las páginas están funcionando!"
    exit 0
else
    echo "⚠️  Algunas páginas tienen problemas"
    exit 1
fi
