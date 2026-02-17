#!/bin/bash
# Script para crear backup de PostgreSQL

BACKUP_DIR="$(dirname "$0")/../../backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/postgres_backup_$TIMESTAMP.sql.gz"

echo "💾 Creando backup de PostgreSQL..."
mkdir -p "$BACKUP_DIR"

# Crear backup comprimido
docker exec vasos-postgres pg_dump -U postgres vasos_ecommerce | gzip > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "✅ Backup creado exitosamente: $BACKUP_FILE ($SIZE)"
    
    # Limpiar backups antiguos (mantener últimos 30 días)
    find "$BACKUP_DIR" -name "postgres_backup_*.sql.gz" -mtime +30 -delete
    echo "🧹 Backups antiguos limpiados (>30 días)"
else
    echo "❌ Error creando backup"
    exit 1
fi
