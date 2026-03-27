package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gorilla/mux"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	jwtutil "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/jwt"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"golang.org/x/crypto/bcrypt"
)

const defaultAuthTokenDuration = 7 * 24 * time.Hour

func getAuthTokenDuration() time.Duration {
	configuredHours := strings.TrimSpace(os.Getenv("AUTH_TOKEN_TTL_HOURS"))
	if configuredHours == "" {
		return defaultAuthTokenDuration
	}

	hours, err := time.ParseDuration(configuredHours + "h")
	if err != nil || hours <= 0 {
		logger.Warn("Invalid AUTH_TOKEN_TTL_HOURS value, using default 7d")
		return defaultAuthTokenDuration
	}

	return hours
}

func getAuthTokenMaxAgeSeconds(duration time.Duration) int {
	return int(duration.Seconds())
}

type AuthHandler struct {
	db *pgxpool.Pool
}

func NewAuthHandler(db *pgxpool.Pool) *AuthHandler {
	return &AuthHandler{db: db}
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type RegisterRequest struct {
	Email     string `json:"email"`
	Password  string `json:"password"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
}

type GoogleAuthRequest struct {
	GoogleID string `json:"google_id"`
	Email    string `json:"email"`
	Name     string `json:"name"`
	Picture  string `json:"picture"`
}

type AuthResponse struct {
	Token string      `json:"token"`
	User  UserProfile `json:"user"`
}

type UserProfile struct {
	ID        int    `json:"id"`
	Email     string `json:"email"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	Role      string `json:"role"`
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate input
	if req.Email == "" || req.Password == "" {
		response.BadRequest(w, "Email and password are required")
		return
	}

	// Query user from database
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var user struct {
		ID           int
		Email        string
		PasswordHash string
		FirstName    string
		LastName     string
		Role         string
	}

	query := `SELECT id, email, password_hash, first_name, last_name, role 
	          FROM users WHERE email = $1`

	err := h.db.QueryRow(ctx, query, req.Email).Scan(
		&user.ID,
		&user.Email,
		&user.PasswordHash,
		&user.FirstName,
		&user.LastName,
		&user.Role,
	)

	if err == pgx.ErrNoRows {
		response.Unauthorized(w, "Invalid email or password")
		return
	}
	if err != nil {
		logger.Error("Database error during login:", err)
		response.Error(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Internal server error")
		return
	}

	// Verify password
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		response.Unauthorized(w, "Invalid email or password")
		return
	}

	authTokenDuration := getAuthTokenDuration()
	maxAgeSeconds := getAuthTokenMaxAgeSeconds(authTokenDuration)

	// Generate JWT token with configurable duration
	token, err := jwtutil.GenerateToken(user.ID, user.Email, user.Role, authTokenDuration)
	if err != nil {
		logger.Error("Failed to generate token:", err)
		response.Error(w, http.StatusInternalServerError, "TOKEN_ERROR", "Failed to generate token")
		return
	}

	// Set cookie in the browser (HttpOnly=false for client-side reading)
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		Path:     "/",
		MaxAge:   maxAgeSeconds,
		HttpOnly: false, // Allow JavaScript to read it
		Secure:   false, // false for HTTP localhost
		SameSite: http.SameSiteLaxMode,
	})

	// Return success response
	authResp := AuthResponse{
		Token: token,
		User: UserProfile{
			ID:        user.ID,
			Email:     user.Email,
			FirstName: user.FirstName,
			LastName:  user.LastName,
			Role:      user.Role,
		},
	}

	response.Success(w, authResp)
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate input
	if req.Email == "" || req.Password == "" || req.FirstName == "" {
		response.BadRequest(w, "Email, password, and first name are required")
		return
	}

	// Check if user already exists
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var exists bool
	checkQuery := `SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)`
	if err := h.db.QueryRow(ctx, checkQuery, req.Email).Scan(&exists); err != nil {
		logger.Error("Database error checking user:", err)
		response.Error(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Internal server error")
		return
	}

	if exists {
		response.Error(w, http.StatusConflict, "CONFLICT", "User with this email already exists")
		return
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		logger.Error("Failed to hash password:", err)
		response.Error(w, http.StatusInternalServerError, "PASSWORD_ERROR", "Failed to process password")
		return
	}

	// Insert new user (default role is CUSTOMER)
	insertQuery := `
		INSERT INTO users (email, password_hash, first_name, last_name, role, created_at, updated_at)
		VALUES ($1, $2, $3, $4, 'CUSTOMER', NOW(), NOW())
		RETURNING id, email, first_name, last_name, role
	`

	var user UserProfile
	err = h.db.QueryRow(ctx, insertQuery,
		req.Email,
		string(hashedPassword),
		req.FirstName,
		req.LastName,
	).Scan(&user.ID, &user.Email, &user.FirstName, &user.LastName, &user.Role)

	if err != nil {
		logger.Error("Failed to create user:", err)
		response.Error(w, http.StatusInternalServerError, "CREATE_ERROR", "Failed to create user")
		return
	}

	authTokenDuration := getAuthTokenDuration()
	maxAgeSeconds := getAuthTokenMaxAgeSeconds(authTokenDuration)

	// Generate JWT token with configurable duration
	token, err := jwtutil.GenerateToken(user.ID, user.Email, user.Role, authTokenDuration)
	if err != nil {
		logger.Error("Failed to generate token:", err)
		response.Error(w, http.StatusInternalServerError, "TOKEN_ERROR", "Failed to generate token")
		return
	}

	// Set cookie in the browser (HttpOnly=false for client-side reading)
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		Path:     "/",
		MaxAge:   maxAgeSeconds,
		HttpOnly: false, // Allow JavaScript to read it
		Secure:   false, // false for HTTP localhost
		SameSite: http.SameSiteLaxMode,
	})

	// Return success response
	authResp := AuthResponse{
		Token: token,
		User:  user,
	}

	response.Created(w, authResp)

	go h.sendWelcomeEmail(req.Email, req.FirstName)
}

func (h *AuthHandler) GetProfile(w http.ResponseWriter, r *http.Request) {
	// Extract user ID from context (set by auth middleware)
	userID, ok := r.Context().Value("userID").(int)
	if !ok {
		response.Unauthorized(w, "Invalid authentication")
		return
	}

	// Query user from database
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var user struct {
		ID        int     `json:"id"`
		Email     string  `json:"email"`
		FirstName string  `json:"firstName"`
		LastName  string  `json:"lastName"`
		Phone     *string `json:"phone"`
		Address   *string `json:"address"`
		City      *string `json:"city"`
		Region    *string `json:"region"`
		Role      string  `json:"role"`
	}
	query := `SELECT id, email, first_name, last_name, phone, address, city, region, role FROM users WHERE id = $1`

	err := h.db.QueryRow(ctx, query, userID).Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.Phone,
		&user.Address,
		&user.City,
		&user.Region,
		&user.Role,
	)

	if err == pgx.ErrNoRows {
		response.Error(w, http.StatusNotFound, "NOT_FOUND", "User not found")
		return
	}
	if err != nil {
		logger.Error("Database error fetching user profile:", err)
		response.Error(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Internal server error")
		return
	}

	response.Success(w, user)
}

func (h *AuthHandler) GoogleAuth(w http.ResponseWriter, r *http.Request) {
	var req GoogleAuthRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.GoogleID == "" || req.Email == "" {
		response.BadRequest(w, "Google ID and email are required")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var user struct {
		ID        int
		Email     string
		FirstName string
		LastName  string
		Role      string
		GoogleID  *string
	}

	checkQuery := `SELECT id, email, first_name, last_name, role, google_id FROM users WHERE google_id = $1 OR email = $2`
	err := h.db.QueryRow(ctx, checkQuery, req.GoogleID, req.Email).Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.Role,
		&user.GoogleID,
	)

	if err == pgx.ErrNoRows {
		nameParts := strings.Split(req.Name, " ")
		firstName := nameParts[0]
		lastName := ""
		if len(nameParts) > 1 {
			lastName = strings.Join(nameParts[1:], " ")
		}

		insertQuery := `
			INSERT INTO users (email, password_hash, first_name, last_name, role, google_id, profile_picture, created_at, updated_at)
			VALUES ($1, '', $2, $3, 'CUSTOMER', $4, $5, NOW(), NOW())
			RETURNING id, email, first_name, last_name, role
		`

		err = h.db.QueryRow(ctx, insertQuery, req.Email, firstName, lastName, req.GoogleID, req.Picture).Scan(
			&user.ID,
			&user.Email,
			&user.FirstName,
			&user.LastName,
			&user.Role,
		)

		if err != nil {
			logger.Error("Failed to create user from Google:", err)
			response.Error(w, http.StatusInternalServerError, "CREATE_ERROR", "Failed to create user")
			return
		}

		go h.sendWelcomeEmail(user.Email, user.FirstName)
	} else if err != nil {
		logger.Error("Database error during Google auth:", err)
		response.Error(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Internal server error")
		return
	} else if user.GoogleID == nil || *user.GoogleID == "" {
		updateQuery := `UPDATE users SET google_id = $1, profile_picture = $2, updated_at = NOW() WHERE id = $3`
		_, err := h.db.Exec(ctx, updateQuery, req.GoogleID, req.Picture, user.ID)
		if err != nil {
			logger.Error("Failed to link Google account:", err)
		}
	}

	authTokenDuration := getAuthTokenDuration()
	maxAgeSeconds := getAuthTokenMaxAgeSeconds(authTokenDuration)

	token, err := jwtutil.GenerateToken(user.ID, user.Email, user.Role, authTokenDuration)
	if err != nil {
		logger.Error("Failed to generate token:", err)
		response.Error(w, http.StatusInternalServerError, "TOKEN_ERROR", "Failed to generate token")
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		Path:     "/",
		MaxAge:   maxAgeSeconds,
		HttpOnly: false,
		Secure:   false,
		SameSite: http.SameSiteLaxMode,
	})

	authResp := AuthResponse{
		Token: token,
		User: UserProfile{
			ID:        user.ID,
			Email:     user.Email,
			FirstName: user.FirstName,
			LastName:  user.LastName,
			Role:      user.Role,
		},
	}

	response.Success(w, authResp)
}

// Admin handlers
func (h *AuthHandler) GetAllUsers(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	query := `SELECT id, email, first_name, last_name, role, created_at, updated_at FROM users ORDER BY created_at DESC`
	rows, err := h.db.Query(ctx, query)
	if err != nil {
		logger.Error("Database error fetching users:", err)
		response.InternalError(w, "Failed to fetch users")
		return
	}
	defer rows.Close()

	type User struct {
		ID        int       `json:"id"`
		Email     string    `json:"email"`
		FirstName string    `json:"firstName"`
		LastName  string    `json:"lastName"`
		Role      string    `json:"role"`
		CreatedAt time.Time `json:"created_at"`
		UpdatedAt time.Time `json:"updated_at"`
	}

	var users []User
	for rows.Next() {
		var user User
		err := rows.Scan(
			&user.ID,
			&user.Email,
			&user.FirstName,
			&user.LastName,
			&user.Role,
			&user.CreatedAt,
			&user.UpdatedAt,
		)
		if err != nil {
			logger.Error("Error scanning user:", err)
			continue
		}
		users = append(users, user)
	}

	if err := rows.Err(); err != nil {
		logger.Error("Rows error:", err)
		response.InternalError(w, "Failed to fetch users")
		return
	}

	response.Success(w, users)
}

func (h *AuthHandler) DeleteUser(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	var userID int
	if _, err := fmt.Sscanf(vars["id"], "%d", &userID); err != nil {
		response.BadRequest(w, "Invalid user ID")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `DELETE FROM users WHERE id = $1`
	result, err := h.db.Exec(ctx, query, userID)
	if err != nil {
		logger.Error("Database error deleting user:", err)
		response.InternalError(w, "Failed to delete user")
		return
	}

	if result.RowsAffected() == 0 {
		response.NotFound(w, "User not found")
		return
	}

	response.Success(w, map[string]string{"message": "User deleted successfully"})
}

func (h *AuthHandler) GetUserDetails(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	var userID int
	if _, err := fmt.Sscanf(vars["id"], "%d", &userID); err != nil {
		response.BadRequest(w, "Invalid user ID")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	type User struct {
		ID        int       `json:"id"`
		Email     string    `json:"email"`
		FirstName string    `json:"firstName"`
		LastName  string    `json:"lastName"`
		Role      string    `json:"role"`
		CreatedAt time.Time `json:"created_at"`
		UpdatedAt time.Time `json:"updated_at"`
	}

	var user User
	query := `SELECT id, email, first_name, last_name, role, created_at, updated_at FROM users WHERE id = $1`
	err := h.db.QueryRow(ctx, query, userID).Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.Role,
		&user.CreatedAt,
		&user.UpdatedAt,
	)
	if err == pgx.ErrNoRows {
		response.NotFound(w, "User not found")
		return
	}
	if err != nil {
		logger.Error("Database error fetching user details:", err)
		response.InternalError(w, "Failed to fetch user details")
		return
	}

	response.Success(w, user)
}

func (h *AuthHandler) UpdateUserRole(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	var userID int
	if _, err := fmt.Sscanf(vars["id"], "%d", &userID); err != nil {
		response.BadRequest(w, "Invalid user ID")
		return
	}

	var req struct {
		Role string `json:"role"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	normalizedRole := strings.ToUpper(strings.TrimSpace(req.Role))
	if normalizedRole != "ADMIN" && normalizedRole != "DRIVER" && normalizedRole != "CUSTOMER" {
		response.BadRequest(w, "Invalid role. Allowed: admin, driver, customer")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2`
	result, err := h.db.Exec(ctx, query, normalizedRole, userID)
	if err != nil {
		logger.Error("Database error updating user role:", err)
		response.InternalError(w, "Failed to update user role")
		return
	}

	if result.RowsAffected() == 0 {
		response.NotFound(w, "User not found")
		return
	}

	response.Success(w, map[string]string{"message": "User role updated successfully"})
}

func (h *AuthHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("userID").(int)
	if !ok {
		response.Unauthorized(w, "Invalid authentication")
		return
	}

	var req struct {
		FirstName string  `json:"first_name"`
		LastName  string  `json:"last_name"`
		Phone     *string `json:"phone"`
		Address   *string `json:"address"`
		City      *string `json:"city"`
		Region    *string `json:"region"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.FirstName == "" || req.LastName == "" {
		response.BadRequest(w, "First name and last name are required")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		UPDATE users 
		SET first_name = $1, last_name = $2, phone = $3, address = $4, city = $5, region = $6, updated_at = NOW()
		WHERE id = $7
		RETURNING id, email, first_name, last_name, phone, address, city, region, role
	`

	var user struct {
		ID        int     `json:"id"`
		Email     string  `json:"email"`
		FirstName string  `json:"firstName"`
		LastName  string  `json:"lastName"`
		Phone     *string `json:"phone"`
		Address   *string `json:"address"`
		City      *string `json:"city"`
		Region    *string `json:"region"`
		Role      string  `json:"role"`
	}

	err := h.db.QueryRow(ctx, query, req.FirstName, req.LastName, req.Phone, req.Address, req.City, req.Region, userID).Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.Phone,
		&user.Address,
		&user.City,
		&user.Region,
		&user.Role,
	)

	if err == pgx.ErrNoRows {
		response.NotFound(w, "User not found")
		return
	}
	if err != nil {
		logger.Error("Database error updating profile:", err)
		response.InternalError(w, "Failed to update profile")
		return
	}

	response.Success(w, user)
}

func (h *AuthHandler) sendWelcomeEmail(toEmail, firstName string) {
	notificationURL := os.Getenv("NOTIFICATION_SERVICE_URL")
	if notificationURL == "" {
		notificationURL = "http://notification-service:8084"
	}

	body := map[string]string{
		"to":      toEmail,
		"subject": "¡Bienvenido a VentaVasos!",
		"body":    fmt.Sprintf("Hola %s, tu cuenta fue creada exitosamente. ¡Ya puedes comprar tus vasos!", firstName),
	}

	data, err := json.Marshal(body)
	if err != nil {
		logger.Error("Failed to marshal welcome email payload:", err)
		return
	}

	resp, err := http.Post(notificationURL+"/api/v1/notifications/email", "application/json", bytes.NewBuffer(data))
	if err != nil {
		logger.Error("Failed to send welcome email notification:", err)
		return
	}
	defer resp.Body.Close()
}
