package middleware

import (
	"fmt"
	"net/http"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"golang.org/x/time/rate"
)

type RateLimiter struct {
	redis    *redis.Client
	limiters map[string]*rate.Limiter
}

func NewRateLimiter(redis *redis.Client) *RateLimiter {
	return &RateLimiter{
		redis:    redis,
		limiters: make(map[string]*rate.Limiter),
	}
}

// Limit applies rate limiting based on IP address
func (rl *RateLimiter) Limit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ip := getIP(r)

		// Check Redis for rate limit
		ctx := r.Context()
		key := fmt.Sprintf("ratelimit:%s", ip)

		// Get current count
		count, err := rl.redis.Get(ctx, key).Int()
		if err == redis.Nil {
			// First request, set counter
			rl.redis.Set(ctx, key, 1, time.Minute)
			count = 1
		} else if err != nil {
			// Redis error, allow request (fail open)
			next.ServeHTTP(w, r)
			return
		}

		// Limit: 100 requests per minute per IP
		const maxRequests = 100
		if count > maxRequests {
			w.Header().Set("X-RateLimit-Limit", fmt.Sprintf("%d", maxRequests))
			w.Header().Set("X-RateLimit-Remaining", "0")
			w.Header().Set("X-RateLimit-Reset", fmt.Sprintf("%d", time.Now().Add(time.Minute).Unix()))

			response.Error(w, http.StatusTooManyRequests, "RATE_LIMIT_EXCEEDED", "Too many requests")
			return
		}

		// Increment counter
		rl.redis.Incr(ctx, key)

		// Add rate limit headers
		w.Header().Set("X-RateLimit-Limit", fmt.Sprintf("%d", maxRequests))
		w.Header().Set("X-RateLimit-Remaining", fmt.Sprintf("%d", maxRequests-count-1))

		next.ServeHTTP(w, r)
	})
}

func getIP(r *http.Request) string {
	// Check X-Forwarded-For header (proxy)
	forwarded := r.Header.Get("X-Forwarded-For")
	if forwarded != "" {
		return forwarded
	}

	// Check X-Real-IP header
	realIP := r.Header.Get("X-Real-IP")
	if realIP != "" {
		return realIP
	}

	// Fallback to RemoteAddr
	return r.RemoteAddr
}
