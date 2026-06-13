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
	r := &OrderRepository{
		db:    db,
		redis: redis,
	}

	// Backward-compatible schema guard for order address.
	_ = r.ensureOrderSchema(context.Background())

	// Backward-compatible schema guard for coupon scope by material.
	_ = r.ensureCouponSchema(context.Background())

	return r
}

func (r *OrderRepository) ensureOrderSchema(ctx context.Context) error {
	query := `
		ALTER TABLE orders
		ADD COLUMN IF NOT EXISTS delivery_address TEXT
	`
	_, err := r.db.Exec(ctx, query)
	return err
}

func (r *OrderRepository) ensureCouponSchema(ctx context.Context) error {
	queries := []string{
		`ALTER TABLE coupons ADD COLUMN IF NOT EXISTS target_material VARCHAR(50)`,
		`ALTER TABLE coupons ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE`,
	}
	for _, q := range queries {
		if _, err := r.db.Exec(ctx, q); err != nil {
			return err
		}
	}
	return nil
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

		err := r.createOrderTransaction(ctx, order, items, true)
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

func (r *OrderRepository) CreateManualOrder(ctx context.Context, order *models.Order, items []models.OrderItem) error {
	return r.createOrderTransaction(ctx, order, items, false)
}

func (r *OrderRepository) GetProductBySKU(ctx context.Context, sku string) (int, float64, error) {
	query := `
		SELECT id, base_price_clp
		FROM products
		WHERE UPPER(sku) = UPPER($1)
		LIMIT 1
	`

	var productID int
	var basePrice float64
	err := r.db.QueryRow(ctx, query, strings.TrimSpace(sku)).Scan(&productID, &basePrice)
	if err != nil {
		return 0, 0, err
	}

	return productID, basePrice, nil
}

// createOrderTransaction performs the actual transaction
func (r *OrderRepository) createOrderTransaction(ctx context.Context, order *models.Order, items []models.OrderItem, clearCart bool) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Insert order with deterministic order_number generation.
	query := `
		WITH next_order AS (
			SELECT nextval('orders_id_seq') AS id
		)
		INSERT INTO orders (id, order_number, user_id, total_amount, discount_amount, coupon_code, status, payment_status, region, delivery_address)
		SELECT
			next_order.id,
			'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(next_order.id::text, 6, '0'),
			$1, $2, $3, $4, $5, $6, $7, $8
		FROM next_order
		RETURNING id, order_number, created_at
	`
	err = tx.QueryRow(ctx, query,
		order.UserID,
		order.TotalAmount,
		order.DiscountAmount,
		order.CouponCode,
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
		INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
		VALUES ($1, $2, $3, $4, $5)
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
		subtotal := float64(item.Quantity) * item.UnitPrice
		_, err = tx.Exec(ctx, itemQuery, order.ID, item.ProductID, item.Quantity, item.UnitPrice, subtotal)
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

	// Clear cart only when order was created from checkout cart flow.
	if clearCart {
		_ = r.ClearCart(ctx, order.UserID)
	}

	return nil
}

func (r *OrderRepository) UpdateOrderAdmin(ctx context.Context, orderID int, deliveryAddress, region string) error {
	query := `
		UPDATE orders
		SET delivery_address = $1,
		    region = $2,
		    updated_at = NOW()
		WHERE id = $3
	`

	cmdTag, err := r.db.Exec(ctx, query, strings.TrimSpace(deliveryAddress), strings.TrimSpace(region), orderID)
	if err != nil {
		return err
	}
	if cmdTag.RowsAffected() == 0 {
		return fmt.Errorf("order not found")
	}

	return nil
}

func (r *OrderRepository) DeleteOrderAdmin(ctx context.Context, orderID int) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Remove logistics dependencies first (returns/updates/shipment) to satisfy FK constraints.
	if _, err := tx.Exec(ctx, `
		DELETE FROM logistics.returns
		WHERE shipment_id IN (
			SELECT id FROM logistics.shipments WHERE order_id = $1
		)
	`, orderID); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		DELETE FROM logistics.shipment_updates
		WHERE shipment_id IN (
			SELECT id FROM logistics.shipments WHERE order_id = $1
		)
	`, orderID); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `DELETE FROM logistics.shipments WHERE order_id = $1`, orderID); err != nil {
		return err
	}

	// Remove items first to avoid legacy FK differences across environments.
	if _, err := tx.Exec(ctx, `DELETE FROM order_items WHERE order_id = $1`, orderID); err != nil {
		return err
	}

	cmdTag, err := tx.Exec(ctx, `DELETE FROM orders WHERE id = $1`, orderID)
	if err != nil {
		return err
	}
	if cmdTag.RowsAffected() == 0 {
		return fmt.Errorf("order not found")
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	return nil
}

// GetByID retrieves an order and its items
func (r *OrderRepository) GetByID(ctx context.Context, id int) (*models.Order, []models.OrderItem, error) {
	// Get order including discount fields
	query := `
		SELECT id, user_id, order_number, total_amount, discount_amount, coupon_code,
		       status, payment_status, region, COALESCE(delivery_address, ''), created_at, updated_at
		FROM orders
		WHERE id = $1
	`
	var order models.Order
	err := r.db.QueryRow(ctx, query, id).Scan(
		&order.ID,
		&order.UserID,
		&order.OrderNumber,
		&order.TotalAmount,
		&order.DiscountAmount,
		&order.CouponCode,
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
		SELECT id, user_id, order_number, total_amount, discount_amount, coupon_code,
		       status, payment_status, region, COALESCE(delivery_address, ''), created_at, updated_at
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
			&order.DiscountAmount,
			&order.CouponCode,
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
		SELECT id, user_id, order_number, total_amount, discount_amount, coupon_code,
		       status, payment_status, region, COALESCE(delivery_address, ''), created_at, updated_at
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
			&order.DiscountAmount,
			&order.CouponCode,
			&order.Status,
			&order.PaymentStatus,
			&order.Region,
			&order.DeliveryAddress,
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
			COUNT(*) as paid_orders,
			0 as pending_orders
		FROM orders
		WHERE created_at BETWEEN $1 AND $2
		  AND status = 'DELIVERED'
		  AND payment_status = 'APPROVED'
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

func (r *OrderRepository) GetOrderNotificationDataByOrderNumber(ctx context.Context, orderNumber string) (string, float64, error) {
	query := `
		SELECT u.email, o.total_amount
		FROM orders o
		JOIN users u ON u.id = o.user_id
		WHERE o.order_number = $1
	`
	var email string
	var totalAmount float64
	if err := r.db.QueryRow(ctx, query, orderNumber).Scan(&email, &totalAmount); err != nil {
		return "", 0, err
	}
	return email, totalAmount, nil
}

// Coupon operations
func (r *OrderRepository) ValidateCoupon(ctx context.Context, code string, userID int, subtotal float64, productIDs []int) (*models.Coupon, error) {
	query := `
		SELECT id, code, discount_type, discount_value, target_material, min_purchase_amount,
		       max_discount_amount, usage_limit, used_count, is_active, is_public,
		       valid_from, valid_until, created_at, updated_at
		FROM coupons
		WHERE code = $1 AND is_active = true
	`

	var coupon models.Coupon
	err := r.db.QueryRow(ctx, query, strings.ToUpper(code)).Scan(
		&coupon.ID,
		&coupon.Code,
		&coupon.DiscountType,
		&coupon.DiscountValue,
		&coupon.TargetMaterial,
		&coupon.MinPurchaseAmount,
		&coupon.MaxDiscountAmount,
		&coupon.UsageLimit,
		&coupon.UsedCount,
		&coupon.IsActive,
		&coupon.IsPublic,
		&coupon.ValidFrom,
		&coupon.ValidUntil,
		&coupon.CreatedAt,
		&coupon.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("cupón no encontrado o inválido")
	}

	if coupon.ValidUntil != nil && time.Now().After(*coupon.ValidUntil) {
		return nil, fmt.Errorf("cupón expirado")
	}

	if time.Now().Before(coupon.ValidFrom) {
		return nil, fmt.Errorf("cupón aún no válido")
	}

	if coupon.UsageLimit != nil && coupon.UsedCount >= *coupon.UsageLimit {
		return nil, fmt.Errorf("cupón alcanzó límite de uso")
	}

	if subtotal < coupon.MinPurchaseAmount {
		return nil, fmt.Errorf("monto mínimo de compra no alcanzado (mínimo: $%.0f)", coupon.MinPurchaseAmount)
	}

	if coupon.TargetMaterial != nil && strings.TrimSpace(*coupon.TargetMaterial) != "" {
		ok, err := r.couponAppliesToProducts(ctx, *coupon.TargetMaterial, productIDs)
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, fmt.Errorf("cupón válido solo para vasos de %s", strings.ToLower(strings.ReplaceAll(*coupon.TargetMaterial, "_", " ")))
		}
	}

	return &coupon, nil
}

func (r *OrderRepository) couponAppliesToProducts(ctx context.Context, targetMaterial string, productIDs []int) (bool, error) {
	if len(productIDs) == 0 {
		return false, nil
	}

	ids := make([]int32, 0, len(productIDs))
	for _, id := range productIDs {
		if id > 0 {
			ids = append(ids, int32(id))
		}
	}
	if len(ids) == 0 {
		return false, nil
	}

	query := `
		SELECT UPPER(COALESCE(material, ''))
		FROM products
		WHERE id = ANY($1::int[])
	`

	rows, err := r.db.Query(ctx, query, ids)
	if err != nil {
		return false, err
	}
	defer rows.Close()

	target := strings.ToUpper(strings.TrimSpace(targetMaterial))
	for rows.Next() {
		var material string
		if err := rows.Scan(&material); err != nil {
			return false, err
		}
		if strings.ToUpper(strings.TrimSpace(material)) == target {
			return true, nil
		}
	}

	if err := rows.Err(); err != nil {
		return false, err
	}

	return false, nil
}

func (r *OrderRepository) CalculateDiscount(coupon *models.Coupon, subtotal float64) float64 {
	var discount float64

	if coupon.DiscountType == "PERCENTAGE" {
		discount = subtotal * (coupon.DiscountValue / 100)
	} else {
		discount = coupon.DiscountValue
	}

	if coupon.MaxDiscountAmount != nil && discount > *coupon.MaxDiscountAmount {
		discount = *coupon.MaxDiscountAmount
	}

	if discount > subtotal {
		discount = subtotal
	}

	return discount
}

func (r *OrderRepository) ApplyCoupon(ctx context.Context, couponID, userID, orderID int, discountApplied float64) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	usageQuery := `
		INSERT INTO coupon_usage (coupon_id, user_id, order_id, discount_applied)
		VALUES ($1, $2, $3, $4)
	`
	_, err = tx.Exec(ctx, usageQuery, couponID, userID, orderID, discountApplied)
	if err != nil {
		return err
	}

	updateQuery := `
		UPDATE coupons
		SET used_count = used_count + 1, updated_at = NOW()
		WHERE id = $1
	`
	_, err = tx.Exec(ctx, updateQuery, couponID)
	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (r *OrderRepository) GetActiveCoupons(ctx context.Context) ([]models.Coupon, error) {
	query := `
		SELECT id, code, discount_type, discount_value, target_material, min_purchase_amount,
		       max_discount_amount, usage_limit, used_count, is_active, is_public,
		       valid_from, valid_until, created_at, updated_at
		FROM coupons
		WHERE is_active = true
		  AND is_public = true
		  AND (valid_until IS NULL OR valid_until >= NOW())
		ORDER BY created_at DESC
	`

	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var coupons []models.Coupon
	for rows.Next() {
		var coupon models.Coupon
		err := rows.Scan(
			&coupon.ID,
			&coupon.Code,
			&coupon.DiscountType,
			&coupon.DiscountValue,
			&coupon.TargetMaterial,
			&coupon.MinPurchaseAmount,
			&coupon.MaxDiscountAmount,
			&coupon.UsageLimit,
			&coupon.UsedCount,
			&coupon.IsActive,
			&coupon.IsPublic,
			&coupon.ValidFrom,
			&coupon.ValidUntil,
			&coupon.CreatedAt,
			&coupon.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		coupons = append(coupons, coupon)
	}

	return coupons, rows.Err()
}

func (r *OrderRepository) GetAllCoupons(ctx context.Context) ([]models.Coupon, error) {
	query := `
		SELECT id, code, discount_type, discount_value, target_material, min_purchase_amount,
		       max_discount_amount, usage_limit, used_count, is_active, is_public,
		       valid_from, valid_until, created_at, updated_at
		FROM coupons
		ORDER BY created_at DESC
	`

	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var coupons []models.Coupon
	for rows.Next() {
		var coupon models.Coupon
		err := rows.Scan(
			&coupon.ID,
			&coupon.Code,
			&coupon.DiscountType,
			&coupon.DiscountValue,
			&coupon.TargetMaterial,
			&coupon.MinPurchaseAmount,
			&coupon.MaxDiscountAmount,
			&coupon.UsageLimit,
			&coupon.UsedCount,
			&coupon.IsActive,
			&coupon.IsPublic,
			&coupon.ValidFrom,
			&coupon.ValidUntil,
			&coupon.CreatedAt,
			&coupon.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		coupons = append(coupons, coupon)
	}

	return coupons, rows.Err()
}

func (r *OrderRepository) CreateCoupon(ctx context.Context, coupon *models.Coupon) error {
	query := `
		INSERT INTO coupons (
			code, discount_type, discount_value, target_material,
			min_purchase_amount, max_discount_amount, usage_limit,
			is_active, is_public, valid_from, valid_until
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, used_count, created_at, updated_at
	`

	return r.db.QueryRow(
		ctx,
		query,
		strings.ToUpper(strings.TrimSpace(coupon.Code)),
		coupon.DiscountType,
		coupon.DiscountValue,
		normalizeNullableUpper(coupon.TargetMaterial),
		coupon.MinPurchaseAmount,
		coupon.MaxDiscountAmount,
		coupon.UsageLimit,
		coupon.IsActive,
		coupon.IsPublic,
		coupon.ValidFrom,
		coupon.ValidUntil,
	).Scan(&coupon.ID, &coupon.UsedCount, &coupon.CreatedAt, &coupon.UpdatedAt)
}

func (r *OrderRepository) SetCouponPublic(ctx context.Context, id int, isPublic bool) error {
	cmdTag, err := r.db.Exec(ctx,
		`UPDATE coupons SET is_public = $1, updated_at = NOW() WHERE id = $2`,
		isPublic, id,
	)
	if err != nil {
		return err
	}
	if cmdTag.RowsAffected() == 0 {
		return fmt.Errorf("cupón no encontrado")
	}
	return nil
}

func (r *OrderRepository) DeleteCouponByID(ctx context.Context, id int) error {
	cmdTag, err := r.db.Exec(ctx, `DELETE FROM coupons WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if cmdTag.RowsAffected() == 0 {
		return fmt.Errorf("cupón no encontrado")
	}
	return nil
}

func (r *OrderRepository) DeleteAllCoupons(ctx context.Context) (int64, error) {
	cmdTag, err := r.db.Exec(ctx, `DELETE FROM coupons`)
	if err != nil {
		return 0, err
	}
	return cmdTag.RowsAffected(), nil
}

func normalizeNullableUpper(value *string) *string {
	if value == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*value)
	if trimmed == "" {
		return nil
	}
	normalized := strings.ToUpper(trimmed)
	return &normalized
}

func (r *OrderRepository) GetAllOrdersPaginated(ctx context.Context, page, limit int, status string) ([]*models.Order, int, error) {
	offset := (page - 1) * limit

	baseQuery := `FROM orders WHERE 1=1`
	args := []interface{}{}
	argPos := 1

	if status != "" {
		baseQuery += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	countQuery := `SELECT COUNT(*) ` + baseQuery
	var total int
	if err := r.db.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	selectQuery := `
		SELECT id, user_id, order_number, total_amount, discount_amount, coupon_code,
		       status, payment_status, region, COALESCE(delivery_address, ''), created_at, updated_at
	` + baseQuery + ` ORDER BY created_at DESC LIMIT $` + fmt.Sprintf("%d", argPos) + ` OFFSET $` + fmt.Sprintf("%d", argPos+1)

	args = append(args, limit, offset)

	rows, err := r.db.Query(ctx, selectQuery, args...)
	if err != nil {
		return nil, 0, err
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
			&order.DiscountAmount,
			&order.CouponCode,
			&order.Status,
			&order.PaymentStatus,
			&order.Region,
			&order.DeliveryAddress,
			&order.CreatedAt,
			&order.UpdatedAt,
		)
		if err != nil {
			return nil, 0, err
		}
		orders = append(orders, order)
	}

	return orders, total, rows.Err()
}

func (r *OrderRepository) UpdatePaymentID(ctx context.Context, orderID int, paymentID string) error {
	query := `
		UPDATE orders
		SET payment_id = $1, updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, paymentID, orderID)
	return err
}

func (r *OrderRepository) UpdatePaymentStatusByOrderNumber(ctx context.Context, orderNumber, paymentStatus, paymentID string) error {
	query := `
		UPDATE orders
		SET payment_status = $1, payment_id = $2, updated_at = NOW()
		WHERE order_number = $3
	`
	_, err := r.db.Exec(ctx, query, paymentStatus, paymentID, orderNumber)
	return err
}

func (r *OrderRepository) GetOrderItems(ctx context.Context, orderID int) ([]struct {
	ProductName string
	Quantity    int
	UnitPrice   float64
}, error) {
	query := `
		SELECT p.name, oi.quantity, oi.unit_price
		FROM order_items oi
		JOIN products p ON p.id = oi.product_id
		WHERE oi.order_id = $1
	`

	rows, err := r.db.Query(ctx, query, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []struct {
		ProductName string
		Quantity    int
		UnitPrice   float64
	}

	for rows.Next() {
		var item struct {
			ProductName string
			Quantity    int
			UnitPrice   float64
		}
		if err := rows.Scan(&item.ProductName, &item.Quantity, &item.UnitPrice); err != nil {
			return nil, err
		}
		items = append(items, item)
	}

	return items, rows.Err()
}
