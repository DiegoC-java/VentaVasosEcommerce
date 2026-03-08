package repository

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
)

type ProductRepository struct {
	db    *pgxpool.Pool
	redis *redis.Client
}

func NewProductRepository(db *pgxpool.Pool, redis *redis.Client) *ProductRepository {
	return &ProductRepository{
		db:    db,
		redis: redis,
	}
}

// GetByID retrieves a product by ID with caching
func (r *ProductRepository) GetByID(ctx context.Context, id int) (*models.Product, error) {
	// Try cache first
	cacheKey := fmt.Sprintf("product:%d", id)
	cached, err := r.redis.Get(ctx, cacheKey).Result()
	if err == nil {
		var product models.Product
		if err := json.Unmarshal([]byte(cached), &product); err == nil {
			return &product, nil
		}
	}

	// Query from database
	query := `
		SELECT id, sku, name, description, base_price_clp, stock, material, 
		       capacity, color, images, rating, reviews, weight, height, width, length,
		       created_at, updated_at
		FROM products
		WHERE id = $1
	`

	var product models.Product
	err = r.db.QueryRow(ctx, query, id).Scan(
		&product.ID,
		&product.SKU,
		&product.Name,
		&product.Description,
		&product.BasePriceCLP,
		&product.Stock,
		&product.Material,
		&product.Capacity,
		&product.Color,
		&product.Images,
		&product.Rating,
		&product.Reviews,
		&product.Weight,
		&product.Height,
		&product.Width,
		&product.Length,
		&product.CreatedAt,
		&product.UpdatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, fmt.Errorf("product not found")
		}
		return nil, err
	}

	// Cache for 1 hour
	productJSON, _ := json.Marshal(product)
	r.redis.Set(ctx, cacheKey, productJSON, time.Hour)

	return &product, nil
}

// List retrieves products with filters and pagination
func (r *ProductRepository) List(ctx context.Context, filters map[string]interface{}, page, limit int) ([]models.Product, int, error) {
	offset := (page - 1) * limit

	// Build query dynamically based on filters
	query := `
		SELECT id, sku, name, description, base_price_clp, stock, material,
		       capacity, color, images, rating, reviews, weight, height, width, length,
		       created_at, updated_at
		FROM products
		WHERE 1=1
	`
	countQuery := `SELECT COUNT(*) FROM products WHERE 1=1`

	args := []interface{}{}
	argPos := 1

	// Apply filters
	if material, ok := filters["material"].(string); ok && material != "" {
		query += fmt.Sprintf(" AND material = $%d", argPos)
		countQuery += fmt.Sprintf(" AND material = $%d", argPos)
		args = append(args, material)
		argPos++
	}

	if minPrice, ok := filters["min_price"].(float64); ok && minPrice > 0 {
		query += fmt.Sprintf(" AND base_price_clp >= $%d", argPos)
		countQuery += fmt.Sprintf(" AND base_price_clp >= $%d", argPos)
		args = append(args, minPrice)
		argPos++
	}

	if maxPrice, ok := filters["max_price"].(float64); ok && maxPrice > 0 {
		query += fmt.Sprintf(" AND base_price_clp <= $%d", argPos)
		countQuery += fmt.Sprintf(" AND base_price_clp <= $%d", argPos)
		args = append(args, maxPrice)
		argPos++
	}

	// Order by
	query += ` ORDER BY created_at DESC`

	// Pagination
	query += fmt.Sprintf(" LIMIT $%d OFFSET $%d", argPos, argPos+1)
	args = append(args, limit, offset)

	// Get total count
	var total int
	err := r.db.QueryRow(ctx, countQuery, args[:argPos-1]...).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	// Get products
	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	products := []models.Product{}
	for rows.Next() {
		var product models.Product
		err := rows.Scan(
			&product.ID,
			&product.SKU,
			&product.Name,
			&product.Description,
			&product.BasePriceCLP,
			&product.Stock,
			&product.Material,
			&product.Capacity,
			&product.Color,
			&product.Images,
			&product.Rating,
			&product.Reviews,
			&product.Weight,
			&product.Height,
			&product.Width,
			&product.Length,
			&product.CreatedAt,
			&product.UpdatedAt,
		)
		if err != nil {
			return nil, 0, err
		}
		products = append(products, product)
	}

	return products, total, nil
}

// Create creates a new product
func (r *ProductRepository) Create(ctx context.Context, product *models.Product) error {
	query := `
		INSERT INTO products (sku, name, description, base_price_clp, stock, material, capacity, color, images, weight, height, width, length)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, created_at, updated_at
	`

	err := r.db.QueryRow(
		ctx,
		query,
		product.SKU,
		product.Name,
		product.Description,
		product.BasePriceCLP,
		product.Stock,
		product.Material,
		product.Capacity,
		product.Color,
		product.Images,
		product.Weight,
		product.Height,
		product.Width,
		product.Length,
	).Scan(&product.ID, &product.CreatedAt, &product.UpdatedAt)

	return err
}

// Update updates an existing product
func (r *ProductRepository) Update(ctx context.Context, product *models.Product) error {
	query := `
		UPDATE products
		SET sku = $1, name = $2, description = $3, base_price_clp = $4, 
		    stock = $5, material = $6, capacity = $7, color = $8, images = $9,
		    weight = $10, height = $11, width = $12, length = $13, updated_at = NOW()
		WHERE id = $14
	`

	result, err := r.db.Exec(
		ctx,
		query,
		product.SKU,
		product.Name,
		product.Description,
		product.BasePriceCLP,
		product.Stock,
		product.Material,
		product.Capacity,
		product.Color,
		product.Images,
		product.Weight,
		product.Height,
		product.Width,
		product.Length,
		product.ID,
	)

	if err != nil {
		return err
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("product not found")
	}

	// Invalidate cache
	cacheKey := fmt.Sprintf("product:%d", product.ID)
	r.redis.Del(ctx, cacheKey)

	return nil
}

// UpdateStock updates product stock
func (r *ProductRepository) UpdateStock(ctx context.Context, id, quantity int) error {
	query := `
		UPDATE products
		SET stock = stock + $1, updated_at = NOW()
		WHERE id = $2
	`

	result, err := r.db.Exec(ctx, query, quantity, id)
	if err != nil {
		return err
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("product not found")
	}

	// Invalidate cache
	cacheKey := fmt.Sprintf("product:%d", id)
	r.redis.Del(ctx, cacheKey)

	return nil
}

// GetDynamicPrice retrieves dynamic price for a product
func (r *ProductRepository) GetDynamicPrice(ctx context.Context, productID int, region string) (*models.DynamicPrice, error) {
	query := `
		SELECT id, product_id, region, base_price, adjusted_price, demand_multiplier, 
		       stock_level, is_active, valid_from, valid_until, reason, created_at
		FROM dynamic_prices
		WHERE product_id = $1 
		  AND region = $2
		  AND is_active = true
		  AND valid_from <= NOW()
		  AND valid_until >= NOW()
		ORDER BY created_at DESC
		LIMIT 1
	`

	var dp models.DynamicPrice
	err := r.db.QueryRow(ctx, query, productID, region).Scan(
		&dp.ID,
		&dp.ProductID,
		&dp.Region,
		&dp.BasePrice,
		&dp.AdjustedPrice,
		&dp.DemandMultiplier,
		&dp.StockLevel,
		&dp.IsActive,
		&dp.ValidFrom,
		&dp.ValidUntil,
		&dp.Reason,
		&dp.CreatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil // No dynamic price found
		}
		return nil, err
	}

	return &dp, nil
}

// Admin operations
func (r *ProductRepository) GetInventoryReport(ctx context.Context) (map[string]interface{}, error) {
	query := `
		SELECT 
			COUNT(*) as total_products,
			SUM(stock) as total_stock,
			COUNT(CASE WHEN stock <= 10 THEN 1 END) as low_stock_products,
			COUNT(CASE WHEN stock = 0 THEN 1 END) as out_of_stock_products,
			AVG(base_price_clp) as average_price,
			SUM(base_price_clp * stock) as total_inventory_value
		FROM products
	`

	var totalProducts, totalStock, lowStockProducts, outOfStockProducts int
	var averagePrice, totalInventoryValue float64

	err := r.db.QueryRow(ctx, query).Scan(
		&totalProducts,
		&totalStock,
		&lowStockProducts,
		&outOfStockProducts,
		&averagePrice,
		&totalInventoryValue,
	)
	if err != nil {
		return nil, err
	}

	// Get products by material
	materialQuery := `
		SELECT material, COUNT(*) as count, SUM(stock) as total_stock
		FROM products
		GROUP BY material
		ORDER BY count DESC
	`

	rows, err := r.db.Query(ctx, materialQuery)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	materialStats := make([]map[string]interface{}, 0)
	for rows.Next() {
		var material string
		var count, totalStock int
		if err := rows.Scan(&material, &count, &totalStock); err != nil {
			continue
		}
		materialStats = append(materialStats, map[string]interface{}{
			"material":    material,
			"count":       count,
			"total_stock": totalStock,
		})
	}

	return map[string]interface{}{
		"total_products":        totalProducts,
		"total_stock":           totalStock,
		"low_stock_products":    lowStockProducts,
		"out_of_stock_products": outOfStockProducts,
		"average_price":         averagePrice,
		"total_inventory_value": totalInventoryValue,
		"by_material":           materialStats,
	}, nil
}
