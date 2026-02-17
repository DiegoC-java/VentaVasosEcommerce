#!/bin/bash
# Script para restaurar backup de PostgreSQL

if [ -z "$1" ]; then
    echo "❌ Error: Debes especificar el archivo de backup"
    echo "Uso: ./restore-postgres.sh <archivo_backup.sql.gz>"
    echo ""
    echo "Backups disponibles:"
    ls -lh "$(dirname "$0")/../../backups/"*.sql.gz 2>/dev/null || echo "  No hay backups disponibles"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: El archivo $BACKUP_FILE no existe"
    exit 1
fi

echo "⚠️  ADVERTENCIA: Esto eliminará todos los datos actuales"
read -p "¿Continuar? (escribe 'SI' para confirmar): " confirm

if [ "$confirm" != "SI" ]; then
    echo "❌ Operación cancelada"
    exit 0
fi

echo "📦 Restaurando desde: $BACKUP_FILE"

# Restaurar backup
gunzip -c "$BACKUP_FILE" | docker exec -i vasos-postgres psql -U postgres vasos_ecommerce

if [ $? -eq 0 ]; then
    echo "✅ Backup restaurado exitosamente"
else
    echo "❌ Error restaurando backup"
    exit 1
fi
