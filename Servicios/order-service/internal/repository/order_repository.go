package repository

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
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

// CreateOrder inserts a new order with items
func (r *OrderRepository) CreateOrder(ctx context.Context, order *models.Order, items []models.OrderItem) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Insert order
	query := `
		INSERT INTO orders.orders (user_id, total_amount, status, region)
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
		INSERT INTO orders.order_items (order_id, product_id, quantity, unit_price)
		VALUES ($1, $2, $3, $4)
	`
	for _, item := range items {
		_, err := tx.Exec(ctx, itemQuery, order.ID, item.ProductID, item.Quantity, item.UnitPrice)
		if err != nil {
			return err
		}

		// Decrement stock
		stockQuery := `UPDATE catalog.products SET stock = stock - $1 WHERE id = $2 AND stock >= $1`
		result, err := tx.Exec(ctx, stockQuery, item.Quantity, item.ProductID)
		if err != nil {
			return err
		}
		if result.RowsAffected() == 0 {
			return fmt.Errorf("insufficient stock for product %d", item.ProductID)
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
		FROM orders.orders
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
		FROM orders.order_items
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
		FROM orders.orders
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
		UPDATE orders.orders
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
