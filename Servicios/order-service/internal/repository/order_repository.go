package repository

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
)

const (
	maxRetries = 3
	retryDelay = 100 * time.Millisecond
)

type OrderRepository struct {
	db    *pgxpool.Pool
	redis *redis.Client
}

func NewOrderRepository(db *pgxpool.Pool, redis *redis.Client) *OrderRepository {
	return &OrderRepository{
		db:    db,
		redis: redis,
	}
}

// isDeadlockError checks if the error is a deadlock or serialization failure
func isDeadlockError(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		// 40P01: deadlock_detected
		// 40001: serialization_failure
		return pgErr.Code == "40P01" || pgErr.Code == "40001"
	}
	return strings.Contains(err.Error(), "deadlock") || strings.Contains(err.Error(), "serialization")
}

// CreateOrder inserts a new order with items (with deadlock retry logic)
func (r *OrderRepository) CreateOrder(ctx context.Context, order *models.Order, items []models.OrderItem) error {
	var lastErr error
	
	for attempt := 0; attempt < maxRetries; attempt++ {
		if attempt > 0 {
			// Wait before retrying
			time.Sleep(retryDelay * time.Duration(attempt))
		}
		
		err := r.createOrderTransaction(ctx, order, items)
		if err == nil {
			return nil
		}
		
		// Retry only on deadlock errors
		if !isDeadlockError(err) {
			return err
		}
		
		lastErr = err
	}
	
	return fmt.Errorf("failed after %d retries due to deadlock: %w", maxRetries, lastErr)
}

// createOrderTransaction performs the actual transaction
func (r *OrderRepository) createOrderTransaction(ctx context.Context, order *models.Order, items []models.OrderItem) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Insert order
	query := `
		INSERT INTO orders (user_id, total_amount, status, region)
		VALUES ($1, $2, $3, $4)
		RETURNING id, order_number, created_at
	`
	err = tx.QueryRow(ctx, query,
		order.UserID,
		order.TotalAmount,
		order.Status,
		order.Region,
	).Scan(&order.ID, &order.OrderNumber, &order.CreatedAt)
	if err != nil {
		return err
	}

	// Insert order items
	itemQuery := `
		INSERT INTO order_items (order_id, product_id, quantity, unit_price)
		VALUES ($1, $2, $3, $4)
	`
	for _, item := range items {
		_, err := tx.Exec(ctx, itemQuery, order.ID, item.ProductID, item.Quantity, item.UnitPrice)
		if err != nil {
			return err
		}

		// Lock product row and check stock (SELECT FOR UPDATE)
		var currentStock int
		lockQuery := `SELECT stock FROM products WHERE id = $1 FOR UPDATE`
		err = tx.QueryRow(ctx, lockQuery, item.ProductID).Scan(&currentStock)
		if err != nil {
			return fmt.Errorf("failed to lock product %d: %w", item.ProductID, err)
		}

		// Verify sufficient stock
		if currentStock < item.Quantity {
			return fmt.Errorf("insufficient stock for product %d (available: %d, requested: %d)",
				item.ProductID, currentStock, item.Quantity)
		}

		// Decrement stock
		stockQuery := `UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2`
		_, err = tx.Exec(ctx, stockQuery, item.Quantity, item.ProductID)
		if err != nil {
			return fmt.Errorf("failed to update stock for product %d: %w", item.ProductID, err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	// Clear cart from Redis
	r.redis.Del(ctx, fmt.Sprintf("cart:%d", order.UserID))

	return nil
}

// GetByID retrieves an order and its items
func (r *OrderRepository) GetByID(ctx context.Context, id int) (*models.Order, []models.OrderItem, error) {
	// Get order
	query := `
		SELECT id, user_id, order_number, total_amount, status, payment_status,
		       region, created_at, updated_at
		FROM orders
		WHERE id = $1
	`
	var order models.Order
	err := r.db.QueryRow(ctx, query, id).Scan(
		&order.ID,
		&order.UserID,
		&order.OrderNumber,
		&order.TotalAmount,
		&order.Status,
		&order.PaymentStatus,
		&order.Region,
		&order.CreatedAt,
		&order.UpdatedAt,
	)
	if err != nil {
		return nil, nil, err
	}

	// Get order items
	itemQuery := `
		SELECT id, order_id, product_id, quantity, unit_price
		FROM order_items
		WHERE order_id = $1
	`
	rows, err := r.db.Query(ctx, itemQuery, id)
	if err != nil {
		return nil, nil, err
	}
	defer rows.Close()

	var items []models.OrderItem
	for rows.Next() {
		var item models.OrderItem
		if err := rows.Scan(&item.ID, &item.OrderID, &item.ProductID, &item.Quantity, &item.UnitPrice); err != nil {
			return nil, nil, err
		}
		items = append(items, item)
	}

	return &order, items, nil
}

// GetByUserID retrieves all orders for a user
func (r *OrderRepository) GetByUserID(ctx context.Context, userID int) ([]models.Order, error) {
	query := `
		SELECT id, user_id, order_number, total_amount, status, payment_status,
		       region, created_at, updated_at
		FROM orders
		WHERE user_id = $1
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []models.Order
	for rows.Next() {
		var order models.Order
		if err := rows.Scan(
			&order.ID,
			&order.UserID,
			&order.OrderNumber,
			&order.TotalAmount,
			&order.Status,
			&order.PaymentStatus,
			&order.Region,
			&order.CreatedAt,
			&order.UpdatedAt,
		); err != nil {
			return nil, err
		}
		orders = append(orders, order)
	}

	return orders, nil
}

// UpdateStatus updates order status
func (r *OrderRepository) UpdateStatus(ctx context.Context, id int, status, paymentStatus string) error {
	query := `
		UPDATE orders
		SET status = $1, payment_status = $2, updated_at = NOW()
		WHERE id = $3
	`
	_, err := r.db.Exec(ctx, query, status, paymentStatus, id)
	return err
}

// Cart operations
func (r *OrderRepository) GetCart(ctx context.Context, userID int) (map[string]interface{}, error) {
	key := fmt.Sprintf("cart:%d", userID)
	data, err := r.redis.Get(ctx, key).Result()
	if err == redis.Nil {
		return map[string]interface{}{"items": []interface{}{}, "total": 0}, nil
	}
	if err != nil {
		return nil, err
	}

	var cart map[string]interface{}
	if err := json.Unmarshal([]byte(data), &cart); err != nil {
		return nil, err
	}

	return cart, nil
}

func (r *OrderRepository) SaveCart(ctx context.Context, userID int, cart map[string]interface{}) error {
	key := fmt.Sprintf("cart:%d", userID)
	data, err := json.Marshal(cart)
	if err != nil {
		return err
	}

	return r.redis.Set(ctx, key, data, 24*time.Hour).Err()
}

func (r *OrderRepository) ClearCart(ctx context.Context, userID int) error {
	key := fmt.Sprintf("cart:%d", userID)
	return r.redis.Del(ctx, key).Err()
}
