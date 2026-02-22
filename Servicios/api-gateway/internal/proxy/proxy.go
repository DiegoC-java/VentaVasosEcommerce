package proxy

import (
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"

	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type ServiceProxy struct {
	catalogURL  string
	orderURL    string
	trackingURL string
}

func NewServiceProxy() *ServiceProxy {
	return &ServiceProxy{
		catalogURL:  getEnvOrDefault("CATALOG_SERVICE_URL", "http://localhost:8081"),
		orderURL:    getEnvOrDefault("ORDER_SERVICE_URL", "http://localhost:8082"),
		trackingURL: getEnvOrDefault("TRACKING_SERVICE_URL", "http://localhost:8083"),
	}
}

func (sp *ServiceProxy) ProxyToCatalog(w http.ResponseWriter, r *http.Request) {
	sp.proxyRequest(w, r, sp.catalogURL)
}

func (sp *ServiceProxy) ProxyToOrder(w http.ResponseWriter, r *http.Request) {
	sp.proxyRequest(w, r, sp.orderURL)
}

func (sp *ServiceProxy) ProxyToTracking(w http.ResponseWriter, r *http.Request) {
	sp.proxyRequest(w, r, sp.trackingURL)
}

func (sp *ServiceProxy) proxyRequest(w http.ResponseWriter, r *http.Request, targetURL string) {
	// Build target URL
	target, err := url.Parse(targetURL)
	if err != nil {
		logger.Error("Failed to parse target URL:", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// Remove /api/v1 prefix and prepend it back for backend services
	path := strings.TrimPrefix(r.URL.Path, "/api/v1")
	target.Path = "/api/v1" + path
	target.RawQuery = r.URL.RawQuery

	// Create proxy request
	proxyReq, err := http.NewRequest(r.Method, target.String(), r.Body)
	if err != nil {
		logger.Error("Failed to create proxy request:", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// Copy headers
	for key, values := range r.Header {
		for _, value := range values {
			proxyReq.Header.Add(key, value)
		}
	}

	// Execute request
	client := &http.Client{}
	resp, err := client.Do(proxyReq)
	if err != nil {
		logger.Error("Failed to proxy request:", err)
		http.Error(w, "Service unavailable", http.StatusServiceUnavailable)
		return
	}
	defer resp.Body.Close()

	// Copy response headers
	for key, values := range resp.Header {
		for _, value := range values {
			w.Header().Add(key, value)
		}
	}

	// Copy status code
	w.WriteHeader(resp.StatusCode)

	// Copy body
	io.Copy(w, resp.Body)

	logger.WithFields(logrus.Fields{
		"method": r.Method,
		"path":   r.URL.Path,
		"target": target.String(),
		"status": resp.StatusCode,
	}).Debug("Request proxied")
}

func getEnvOrDefault(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
