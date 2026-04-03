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

type ProductReview struct {
	ID           int       `json:"id"`
	ProductID    int       `json:"product_id"`
	UserID       int       `json:"user_id"`
	Rating       int       `json:"rating"`
	Comment      string    `json:"comment"`
	ReviewerName string    `json:"reviewer_name"`
	CreatedAt    time.Time `json:"created_at"`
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

	// Apply filters - Material/Categoría
	if material, ok := filters["material"].(string); ok && material != "" {
		query += fmt.Sprintf(" AND material = $%d", argPos)
		countQuery += fmt.Sprintf(" AND material = $%d", argPos)
		args = append(args, material)
		argPos++
	}

	// Filter by price range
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

	// Filter by search text (nombre, descripción, SKU)
	if search, ok := filters["search"].(string); ok && search != "" {
		query += fmt.Sprintf(" AND (name ILIKE $%d OR description ILIKE $%d OR sku ILIKE $%d)", argPos, argPos, argPos)
		countQuery += fmt.Sprintf(" AND (name ILIKE $%d OR description ILIKE $%d OR sku ILIKE $%d)", argPos, argPos, argPos)
		args = append(args, "%"+search+"%")
		argPos++
	}

	// Filter by stock availability
	if inStock, ok := filters["in_stock"].(bool); ok && inStock {
		query += " AND stock > 0"
		countQuery += " AND stock > 0"
	}

	// Filter by minimum rating
	if minRating, ok := filters["min_rating"].(float64); ok && minRating > 0 {
		query += fmt.Sprintf(" AND rating >= $%d", argPos)
		countQuery += fmt.Sprintf(" AND rating >= $%d", argPos)
		args = append(args, minRating)
		argPos++
	}

	// Order by
	orderByClause := "created_at DESC"
	if sort, ok := filters["sort"].(string); ok {
		switch sort {
		case "price_asc":
			orderByClause = "base_price_clp ASC"
		case "price_desc":
			orderByClause = "base_price_clp DESC"
		case "name":
			orderByClause = "name ASC"
		case "rating":
			orderByClause = "rating DESC, reviews DESC"
		case "newest":
			orderByClause = "created_at DESC"
		case "popular":
			orderByClause = "reviews DESC, rating DESC"
		}
	}
	query += fmt.Sprintf(" ORDER BY %s", orderByClause)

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

// Delete removes a product permanently.
func (r *ProductRepository) Delete(ctx context.Context, id int) error {
	query := `DELETE FROM products WHERE id = $1`

	result, err := r.db.Exec(ctx, query, id)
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

func (r *ProductRepository) ensureReviewsTable(ctx context.Context) error {
	query := `
		CREATE TABLE IF NOT EXISTS public.product_reviews (
			id SERIAL PRIMARY KEY,
			product_id INT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
			user_id INT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
			rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
			comment TEXT,
			created_at TIMESTAMP DEFAULT NOW(),
			updated_at TIMESTAMP DEFAULT NOW(),
			UNIQUE(product_id, user_id)
		)
	`

	_, err := r.db.Exec(ctx, query)
	return err
}

func (r *ProductRepository) UpsertReview(ctx context.Context, productID, userID, rating int, comment string) error {
	if err := r.ensureReviewsTable(ctx); err != nil {
		return err
	}

	query := `
		INSERT INTO public.product_reviews (product_id, user_id, rating, comment)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (product_id, user_id)
		DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = NOW()
	`
	if _, err := r.db.Exec(ctx, query, productID, userID, rating, comment); err != nil {
		return err
	}

	aggregateQuery := `
		UPDATE public.products p
		SET rating = agg.avg_rating,
		    reviews = agg.total_reviews,
		    updated_at = NOW()
		FROM (
			SELECT product_id, AVG(rating)::numeric(3,2) AS avg_rating, COUNT(*)::int AS total_reviews
			FROM public.product_reviews
			WHERE product_id = $1
			GROUP BY product_id
		) agg
		WHERE p.id = agg.product_id
	`

	_, err := r.db.Exec(ctx, aggregateQuery, productID)
	return err
}

func (r *ProductRepository) GetProductReviews(ctx context.Context, productID, limit int) ([]ProductReview, error) {
	if err := r.ensureReviewsTable(ctx); err != nil {
		return nil, err
	}

	if limit < 1 || limit > 100 {
		limit = 20
	}

	query := `
		SELECT pr.id, pr.product_id, pr.user_id, pr.rating, COALESCE(pr.comment, ''),
		       CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) AS reviewer_name,
		       pr.created_at
		FROM public.product_reviews pr
		JOIN public.users u ON u.id = pr.user_id
		WHERE pr.product_id = $1
		ORDER BY pr.created_at DESC
		LIMIT $2
	`

	rows, err := r.db.Query(ctx, query, productID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	reviews := []ProductReview{}
	for rows.Next() {
		var review ProductReview
		if err := rows.Scan(
			&review.ID,
			&review.ProductID,
			&review.UserID,
			&review.Rating,
			&review.Comment,
			&review.ReviewerName,
			&review.CreatedAt,
		); err != nil {
			return nil, err
		}
		reviews = append(reviews, review)
	}

	return reviews, rows.Err()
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

// Favorites operations
func (r *ProductRepository) AddToFavorites(ctx context.Context, userID, productID int) error {
	query := `
		INSERT INTO favorites (user_id, product_id, created_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (user_id, product_id) DO NOTHING
	`
	_, err := r.db.Exec(ctx, query, userID, productID)
	return err
}

func (r *ProductRepository) RemoveFromFavorites(ctx context.Context, userID, productID int) error {
	query := `DELETE FROM favorites WHERE user_id = $1 AND product_id = $2`
	_, err := r.db.Exec(ctx, query, userID, productID)
	return err
}

func (r *ProductRepository) GetUserFavorites(ctx context.Context, userID int) ([]models.Product, error) {
	query := `
		SELECT p.id, p.sku, p.name, p.description, p.base_price_clp, p.stock, 
		       p.material, p.capacity, p.color, p.images, p.rating, p.reviews,
		       p.weight, p.height, p.width, p.length, p.created_at, p.updated_at
		FROM products p
		INNER JOIN favorites f ON f.product_id = p.id
		WHERE f.user_id = $1
		ORDER BY f.created_at DESC
	`

	rows, err := r.db.Query(ctx, query, userID)
	if err != nil {
		return nil, err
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
			continue
		}
		products = append(products, product)
	}

	return products, rows.Err()
}

func (r *ProductRepository) IsFavorite(ctx context.Context, userID, productID int) (bool, error) {
	query := `SELECT EXISTS(SELECT 1 FROM favorites WHERE user_id = $1 AND product_id = $2)`
	var exists bool
	err := r.db.QueryRow(ctx, query, userID, productID).Scan(&exists)
	return exists, err
}
