package services

import (
	"context"
	"fmt"

	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/catalog-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
)

type ProductService struct {
	repo *repository.ProductRepository
}

func NewProductService(repo *repository.ProductRepository) *ProductService {
	return &ProductService{
		repo: repo,
	}
}

// GetProduct retrieves a product by ID
func (s *ProductService) GetProduct(ctx context.Context, id int) (*models.Product, error) {
	product, err := s.repo.GetByID(ctx, id)
	if err != nil {
		logger.Error("Failed to get product:", err)
		return nil, err
	}
	return product, nil
}

// ListProducts retrieves products with filters
func (s *ProductService) ListProducts(ctx context.Context, filters map[string]interface{}, page, limit int) ([]models.Product, int, error) {
	products, total, err := s.repo.List(ctx, filters, page, limit)
	if err != nil {
		logger.Error("Failed to list products:", err)
		return nil, 0, err
	}
	return products, total, nil
}

// CreateProduct creates a new product
func (s *ProductService) CreateProduct(ctx context.Context, product *models.Product) error {
	if err := s.validateProduct(product); err != nil {
		return err
	}

	if err := s.repo.Create(ctx, product); err != nil {
		logger.Error("Failed to create product:", err)
		return err
	}

	logger.WithFields(logrus.Fields{
		"product_id": product.ID,
		"sku":        product.SKU,
	}).Info("Product created successfully")

	return nil
}

// UpdateProduct updates an existing product
func (s *ProductService) UpdateProduct(ctx context.Context, product *models.Product) error {
	if err := s.validateProduct(product); err != nil {
		return err
	}

	if err := s.repo.Update(ctx, product); err != nil {
		logger.Error("Failed to update product:", err)
		return err
	}

	logger.WithFields(logrus.Fields{
		"product_id": product.ID,
		"sku":        product.SKU,
	}).Info("Product updated successfully")

	return nil
}

// UpdateStock updates product stock
func (s *ProductService) UpdateStock(ctx context.Context, id, quantity int) error {
	if err := s.repo.UpdateStock(ctx, id, quantity); err != nil {
		logger.Error("Failed to update stock:", err)
		return err
	}

	logger.WithFields(logrus.Fields{
		"product_id": id,
		"quantity":   quantity,
	}).Info("Stock updated successfully")

	return nil
}

// DeleteProduct removes a product by ID.
func (s *ProductService) DeleteProduct(ctx context.Context, id int) error {
	if err := s.repo.Delete(ctx, id); err != nil {
		logger.Error("Failed to delete product:", err)
		return err
	}

	logger.WithFields(logrus.Fields{
		"product_id": id,
	}).Info("Product deleted successfully")

	return nil
}

// GetProductPrice retrieves product price with dynamic pricing
func (s *ProductService) GetProductPrice(ctx context.Context, productID int, region string) (float64, float64, error) {
	product, err := s.repo.GetByID(ctx, productID)
	if err != nil {
		return 0, 0, err
	}

	// Check for dynamic price
	dynamicPrice, err := s.repo.GetDynamicPrice(ctx, productID, region)
	if err != nil {
		logger.Error("Failed to get dynamic price:", err)
		return product.BasePriceCLP, 1.0, nil // Return base price if dynamic fails
	}

	if dynamicPrice != nil {
		return dynamicPrice.AdjustedPrice, dynamicPrice.DemandMultiplier, nil
	}

	return product.BasePriceCLP, 1.0, nil
}

func (s *ProductService) validateProduct(product *models.Product) error {
	if product.SKU == "" {
		return fmt.Errorf("SKU is required")
	}
	if product.Name == "" {
		return fmt.Errorf("name is required")
	}
	if product.BasePriceCLP <= 0 {
		return fmt.Errorf("price must be greater than 0")
	}
	if product.Stock < 0 {
		return fmt.Errorf("stock cannot be negative")
	}
	return nil
}

// Admin operations
func (s *ProductService) GetInventoryReport(ctx context.Context) (map[string]interface{}, error) {
	return s.repo.GetInventoryReport(ctx)
}

func (s *ProductService) AddToFavorites(ctx context.Context, userID, productID int) error {
	return s.repo.AddToFavorites(ctx, userID, productID)
}

func (s *ProductService) RemoveFromFavorites(ctx context.Context, userID, productID int) error {
	return s.repo.RemoveFromFavorites(ctx, userID, productID)
}

func (s *ProductService) GetUserFavorites(ctx context.Context, userID int) ([]models.Product, error) {
	return s.repo.GetUserFavorites(ctx, userID)
}

func (s *ProductService) IsFavorite(ctx context.Context, userID, productID int) (bool, error) {
	return s.repo.IsFavorite(ctx, userID, productID)
}

func (s *ProductService) UpsertReview(ctx context.Context, productID, userID, rating int, comment string) error {
	if rating < 1 || rating > 5 {
		return fmt.Errorf("rating must be between 1 and 5")
	}

	if _, err := s.repo.GetByID(ctx, productID); err != nil {
		return err
	}

	return s.repo.UpsertReview(ctx, productID, userID, rating, comment)
}

func (s *ProductService) GetProductReviews(ctx context.Context, productID, limit int) ([]repository.ProductReview, error) {
	return s.repo.GetProductReviews(ctx, productID, limit)
}
