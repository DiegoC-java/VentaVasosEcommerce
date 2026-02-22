#!/bin/bash

# ============================================
# Verificar que todo esté en su lugar
# ============================================

echo "📋 Verificando estrdockuctura del proyecto..."
echo ""

CHECK="✅"
MISSING="❌"

# Archivos críticos
FILES=(
  "package.json"
  "tsconfig.json"
  "next.config.js"
  ".env.local"
  "docker-compose.yml"
  "prisma/schema.prisma"
  "src/lib/prisma.ts"
  "src/lib/redis.ts"
  "src/lib/jwt.ts"
  "src/lib/password.ts"
  "src/actions/auth.ts"
  "src/components/Header.tsx"
  "src/app/layout.tsx"
  "src/app/page.tsx"
  "src/app/login/page.tsx"
  "src/app/register/page.tsx"
  "README.md"
)

TOTAL=0
FOUND=0

for file in "${FILES[@]}"; do
  TOTAL=$((TOTAL + 1))
  if [ -f "$file" ]; then
    echo "$CHECK $file"
    FOUND=$((FOUND + 1))
  else
    echo "$MISSING $file"
  fi
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Archivos: $FOUND/$TOTAL creados"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ $FOUND -eq $TOTAL ]; then
  echo "✅ TODO ESTÁ LISTO"
  echo ""
  echo "Próximo paso:"
  echo "  pnpm install && pnpm run dev"
  echo ""
else
  echo "⚠️  Faltan $((TOTAL - FOUND)) archivos"
fi
