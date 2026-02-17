package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type HealthHandler struct {
	db    *pgxpool.Pool
	redis *redis.Client
}

func NewHealthHandler(db *pgxpool.Pool, redis *redis.Client) *HealthHandler {
	return &HealthHandler{
		db:    db,
		redis: redis,
	}
}

// Health returns basic health status
func (h *HealthHandler) Health(w http.ResponseWriter, r *http.Request) {
	response.Success(w, map[string]string{
		"status":  "healthy",
		"service": "catalog-service",
		"time":    time.Now().Format(time.RFC3339),
	})
}

// Ready checks if service is ready (DB + Redis)
func (h *HealthHandler) Ready(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	// Check database
	if err := h.db.Ping(ctx); err != nil {
		response.Error(w, http.StatusServiceUnavailable, "NOT_READY", "Database is not ready")
		return
	}

	// Check Redis
	if err := h.redis.Ping(ctx).Err(); err != nil {
		response.Error(w, http.StatusServiceUnavailable, "NOT_READY", "Redis is not ready")
		return
	}

	response.Success(w, map[string]string{
		"status":   "ready",
		"database": "connected",
		"redis":    "connected",
	})
}
