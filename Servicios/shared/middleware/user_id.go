package middleware

import (
	"net/http"
	"strconv"

	"github.com/yourusername/venta-vasos-ecommerce/Servicios/shared/response"
)

// GetUserIDFromHeader extrae y valida el user_id del header X-User-ID
// Centraliza la lógica que estaba duplicada en varios handlers
func GetUserIDFromHeader(r *http.Request) (int, error) {
	userIDStr := r.Header.Get("X-User-ID")
	if userIDStr == "" {
		return 0, &response.AppError{
			Code:    "MISSING_USER_ID",
			Message: "Missing user ID in header",
		}
	}

	userID, err := strconv.Atoi(userIDStr)
	if err != nil || userID <= 0 {
		return 0, &response.AppError{
			Code:    "INVALID_USER_ID",
			Message: "Invalid user ID",
		}
	}

	return userID, nil
}

// ValidateUserID es un helper wrapper que escribe la respuesta de error automáticamente
func ValidateUserID(w http.ResponseWriter, r *http.Request) (int, bool) {
	userID, err := GetUserIDFromHeader(r)
	if err != nil {
		response.Unauthorized(w, err.Error())
		return 0, false
	}
	return userID, true
}
