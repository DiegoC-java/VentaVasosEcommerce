package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	jwtutil "github.com/tu-org/VentaVasosEcommerce/Servicios/shared/jwt"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"golang.org/x/crypto/bcrypt"
)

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

	// Generate JWT token (7 days)
	token, err := jwtutil.GenerateToken(user.ID, user.Email, user.Role, 7*24*time.Hour)
	if err != nil {
		logger.Error("Failed to generate token:", err)
		response.Error(w, http.StatusInternalServerError, "TOKEN_ERROR", "Failed to generate token")
		return
	}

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

	// Generate JWT token (7 days)
	token, err := jwtutil.GenerateToken(user.ID, user.Email, user.Role, 7*24*time.Hour)
	if err != nil {
		logger.Error("Failed to generate token:", err)
		response.Error(w, http.StatusInternalServerError, "TOKEN_ERROR", "Failed to generate token")
		return
	}

	// Return success response
	authResp := AuthResponse{
		Token: token,
		User:  user,
	}

	response.Created(w, authResp)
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

	var user UserProfile
	query := `SELECT id, email, first_name, last_name, role FROM users WHERE id = $1`

	err := h.db.QueryRow(ctx, query, userID).Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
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
