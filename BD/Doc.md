# Bases de Datos - VentaVasosEcommerce

Esta carpeta contiene las configuraciones y datos de las bases de datos del proyecto.

## Estructura

```
BD/
├── postgres/          # PostgreSQL (Base de datos principal)
│   ├── data/         # Datos persistentes (Git ignored)
│   ├── init/         # Scripts de inicialización
│   └── config/       # Configuración personalizada
├── redis/            # Redis (Cache y Pub/Sub)
│   ├── data/         # Datos persistentes (Git ignored)
│   └── config/       # Configuración personalizada
└── docker-compose.yml # Compose específico para BD
```

## Uso

### Iniciar bases de datos
```bash
cd BD
docker-compose up -d
```

### Ver logs
```bash
docker-compose logs -f postgres
docker-compose logs -f redis
```

### Detener bases de datos
```bash
docker-compose down
```

### Resetear datos (¡CUIDADO!)
```bash
docker-compose down -v
rm -rf postgres/data/* redis/data/*
docker-compose up -d
```

## Conexiones

### PostgreSQL
- Host: localhost
- Port: 5432
- Database: vasos_ecommerce
- User: postgres
- Password: postgres_dev_2026

### Redis
- Host: localhost
- Port: 6379
- Password: redis_dev_2026

## Backups

Ver scripts en `postgres/init/backup.sh` y `redis/config/backup.sh`
