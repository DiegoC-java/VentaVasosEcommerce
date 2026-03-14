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

	// Insert order with payment_status and delivery_address
	query := `
		INSERT INTO orders (user_id, total_amount, status, payment_status, region, delivery_address)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, order_number, created_at
	`
	err = tx.QueryRow(ctx, query,
		order.UserID,
		order.TotalAmount,
		order.Status,
		order.PaymentStatus,
		order.Region,
		order.DeliveryAddress,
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
		// Lock product row and check stock (SELECT FOR UPDATE) early to avoid deadlocks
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

		// Insert item
		_, err = tx.Exec(ctx, itemQuery, order.ID, item.ProductID, item.Quantity, item.UnitPrice)
		if err != nil {
			return err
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

	// Clear cart from Redis (Best effort after commit)
	_ = r.ClearCart(ctx, order.UserID)

	return nil
}

// GetByID retrieves an order and its items
func (r *OrderRepository) GetByID(ctx context.Context, id int) (*models.Order, []models.OrderItem, error) {
	// Get order including delivery_address
	query := `
		SELECT id, user_id, order_number, total_amount, status, payment_status,
		       region, delivery_address, created_at, updated_at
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
		&order.DeliveryAddress,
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
		       region, delivery_address, created_at, updated_at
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
			&order.DeliveryAddress,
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

// UpdateStatusByOrderNumber updates order status using the order number
func (r *OrderRepository) UpdateStatusByOrderNumber(ctx context.Context, orderNumber string, status, paymentStatus string) error {
	query := `
		UPDATE orders
		SET status = $1, payment_status = $2, updated_at = NOW()
		WHERE order_number = $3
	`
	_, err := r.db.Exec(ctx, query, status, paymentStatus, orderNumber)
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

// Admin operations
func (r *OrderRepository) GetAllOrders(ctx context.Context) ([]*models.Order, error) {
	query := `
		SELECT id, user_id, order_number, total_amount, status, payment_status,
			   region, created_at, updated_at
		FROM orders
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []*models.Order
	for rows.Next() {
		order := &models.Order{}
		err := rows.Scan(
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
			return nil, err
		}
		orders = append(orders, order)
	}

	return orders, rows.Err()
}

func (r *OrderRepository) UpdateOrderStatus(ctx context.Context, orderID int, status string) error {
	query := `
		UPDATE orders
		SET status = $1, updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, status, orderID)
	return err
}

func (r *OrderRepository) UpdatePaymentStatus(ctx context.Context, orderID int, paymentStatus string) error {
	query := `
		UPDATE orders
		SET payment_status = $1, updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, paymentStatus, orderID)
	return err
}

func (r *OrderRepository) GetSalesReport(ctx context.Context, startDate, endDate time.Time) (map[string]interface{}, error) {
	query := `
		SELECT 
			COUNT(*) as total_orders,
			COALESCE(SUM(total_amount), 0) as total_sales,
			COALESCE(AVG(total_amount), 0) as average_order,
			COUNT(CASE WHEN payment_status = 'APPROVED' THEN 1 END) as paid_orders,
			COUNT(CASE WHEN payment_status = 'PENDING' THEN 1 END) as pending_orders
		FROM orders
		WHERE created_at BETWEEN $1 AND $2
	`

	var totalOrders, paidOrders, pendingOrders int
	var totalSales, averageOrder float64

	err := r.db.QueryRow(ctx, query, startDate, endDate).Scan(
		&totalOrders,
		&totalSales,
		&averageOrder,
		&paidOrders,
		&pendingOrders,
	)
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"period":              "custom",
		"total_orders":        totalOrders,
		"total_revenue":       totalSales,
		"average_order_value": averageOrder,
		"top_products":        []map[string]interface{}{},
		"paid_orders":         paidOrders,
		"pending_orders":      pendingOrders,
		"start_date":          startDate,
		"end_date":            endDate,
		"total_sales":         totalSales,
		"average_order":       averageOrder,
	}, nil
}

func (r *OrderRepository) GetUserEmailByID(ctx context.Context, userID int) (string, error) {
	query := `SELECT email FROM users WHERE id = $1`
	var email string
	if err := r.db.QueryRow(ctx, query, userID).Scan(&email); err != nil {
		return "", err
	}
	return email, nil
}

func (r *OrderRepository) GetOrderNotificationData(ctx context.Context, orderID int) (string, string, float64, error) {
	query := `
		SELECT u.email, o.order_number, o.total_amount
		FROM orders o
		JOIN users u ON u.id = o.user_id
		WHERE o.id = $1
	`

	var email, orderNumber string
	var totalAmount float64
	if err := r.db.QueryRow(ctx, query, orderID).Scan(&email, &orderNumber, &totalAmount); err != nil {
		return "", "", 0, err
	}

	return email, orderNumber, totalAmount, nil
}
