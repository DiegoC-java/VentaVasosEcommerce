# Tracking Service 📍

Microservicio para tracking GPS en tiempo real, cálculo de ETA y WebSockets.

## 🎯 Responsabilidades

- **GPS Tracking en tiempo real** (30s updates)
- **WebSocket Server** para streaming de ubicaciones
- **Redis Pub/Sub** para broadcasting
- **ETA Calculation** (Haversine + traffic)
- **Historial de actualizaciones** con PostGIS
- **Monitoreo de drivers** (health checks)

## 📡 API Endpoints

### REST API

```
GET    /api/v1/shipments/{id}               # Detalles del envío
POST   /api/v1/shipments/{id}/location      # Actualizar GPS (driver app)
GET    /api/v1/shipments/{id}/eta           # Calcular ETA
GET    /api/v1/shipments/{id}/updates       # Historial de ubicaciones
GET    /api/v1/driver/{driver_id}/current   # Envío activo del driver
```

### WebSocket

```
WS     /ws/track/{shipment_id}              # Stream de ubicaciones en tiempo real
```

## 🚀 Inicio Rápido

```bash
# Build
docker build -t vasos/tracking-service:latest -f Dockerfile ../../

# Run
docker run -p 8083:8083 --env-file ../../.env vasos/tracking-service:latest
```

## 🌐 WebSocket Usage

Conecta al endpoint WebSocket para recibir updates en tiempo real:

```javascript
const ws = new WebSocket('ws://localhost:8083/ws/track/1');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Location update:', data);
  // { type: "location_update", latitude: -33.4489, longitude: -70.6693, status: "IN_TRANSIT", timestamp: 1708200000 }
};

ws.onerror = (error) => console.error('WebSocket error:', error);
ws.onclose = () => console.log('WebSocket closed');
```

## 📊 GPS Update Flow

1. **Driver App** envía POST `/api/v1/shipments/1/location` cada 30 segundos
2. **Service** guarda en PostgreSQL + caché Redis (5min TTL)
3. **Service** publica a Redis Pub/Sub (`tracking:1`)
4. **WebSocket Hub** recibe del Pub/Sub y broadcastea a todos los clientes suscritos
5. **Cliente** (web/mobile) recibe update en tiempo real via WebSocket

## 🧮 ETA Calculation

Usa **Haversine formula** para calcular distancia entre ubicación actual y destino:

```
GET /api/v1/shipments/1/eta

Response:
{
  "shipment_id": 1,
  "eta": "2026-02-17T15:30:00Z",
  "eta_unix": 1708185000,
  "distance_km": 12.5,
  "calculated_at": "2026-02-17T14:15:00Z"
}
```

**Fórmula:**
- Distancia = Haversine(lat1, lng1, lat2, lng2)
- ETA = Distancia / Velocidad Promedio (30 km/h en ciudad)

**Mejoras futuras:**
- Integración con API de tráfico (Google Maps, Waze)
- Algoritmo A* para rutas óptimas
- Machine Learning para predicción de demoras

## 🗺️ PostGIS Integration

El servicio usa PostGIS para queries geoespaciales avanzadas:

```sql
-- Encuentra shipments cercanos (dentro de 5km)
SELECT * FROM logistics.shipments
WHERE ST_DWithin(
  ST_SetSRID(ST_MakePoint(current_longitude, current_latitude), 4326)::geography,
  ST_SetSRID(ST_MakePoint(-70.6693, -33.4489), 4326)::geography,
  5000 -- metros
);
```

## 🔧 Variables de Entorno

```env
PORT=8083
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres_dev_2026
DB_NAME=vasos_ecommerce
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_2026
LOG_LEVEL=info
```

## 📦 Dependencias

- `gorilla/mux` - HTTP router
- `gorilla/websocket` - WebSocket server
- `pgx/v5` - PostgreSQL + PostGIS
- `go-redis/v9` - Redis Pub/Sub
- `paulmach/orb` - Geometría geoespacial

---

**Puerto:** 8083  
**WebSocket:** ws://localhost:8083/ws/track/{shipment_id}  
**Última actualización:** 17 de febrero de 2026
