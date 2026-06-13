package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/catalog-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/sanitize"
)

type ProductHandler struct {
	service *services.ProductService
}

// GetProductReviews handles GET /api/v1/products/{id}/reviews
func (h *ProductHandler) GetProductReviews(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	reviews, err := h.service.GetProductReviews(ctx, id, limit)
	if err != nil {
		response.InternalError(w, "Failed to get product reviews")
		return
	}

	response.Success(w, reviews)
}

// UpsertProductReview handles POST /api/v1/products/{id}/reviews
func (h *ProductHandler) UpsertProductReview(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID <= 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		Rating  int    `json:"rating"`
		Comment string `json:"comment"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.Rating < 1 || req.Rating > 5 {
		response.BadRequest(w, "Rating must be between 1 and 5")
		return
	}
	req.Comment = sanitize.Text(req.Comment, 1000)

	if err := h.service.UpsertReview(ctx, productID, userID, req.Rating, req.Comment); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Review saved successfully"})
}

func NewProductHandler(service *services.ProductService) *ProductHandler {
	return &ProductHandler{
		service: service,
	}
}

// ListProducts handles GET /api/v1/products
func (h *ProductHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// Parse query parameters
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit < 1 || limit > 100 {
		limit = 20
	}

	// Build filters
	filters := make(map[string]interface{})

	if material := r.URL.Query().Get("material"); material != "" {
		filters["material"] = material
	}

	if minPrice := r.URL.Query().Get("min_price"); minPrice != "" {
		if price, err := strconv.ParseFloat(minPrice, 64); err == nil {
			filters["min_price"] = price
		}
	}

	if maxPrice := r.URL.Query().Get("max_price"); maxPrice != "" {
		if price, err := strconv.ParseFloat(maxPrice, 64); err == nil {
			filters["max_price"] = price
		}
	}

	if search := r.URL.Query().Get("search"); search != "" {
		filters["search"] = search
	}

	if inStock := r.URL.Query().Get("in_stock"); inStock == "true" {
		filters["in_stock"] = true
	}

	if minRating := r.URL.Query().Get("min_rating"); minRating != "" {
		if rating, err := strconv.ParseFloat(minRating, 64); err == nil && rating >= 1 && rating <= 5 {
			filters["min_rating"] = rating
		}
	}

	if sort := r.URL.Query().Get("sort"); sort != "" {
		filters["sort"] = sort
	}

	// Get products
	products, total, err := h.service.ListProducts(ctx, filters, page, limit)
	if err != nil {
		response.InternalError(w, "Failed to retrieve products")
		return
	}

	response.WithPagination(w, products, page, limit, total)
}

// GetProduct handles GET /api/v1/products/{id}
func (h *ProductHandler) GetProduct(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	product, err := h.service.GetProduct(ctx, id)
	if err != nil {
		response.NotFound(w, "Product not found")
		return
	}

	response.Success(w, product)
}

// CreateProduct handles POST /api/v1/products
func (h *ProductHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var product models.Product
	if err := json.NewDecoder(r.Body).Decode(&product); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	product.Name = sanitize.Text(product.Name, 255)
	product.Description = sanitize.Text(product.Description, 2000)
	product.SKU = sanitize.AlphaNum(product.SKU)
	product.Material = sanitize.Text(product.Material, 100)
	product.Color = sanitize.Text(product.Color, 100)

	// Validate required fields
	if product.SKU == "" || product.Name == "" || product.BasePriceCLP <= 0 {
		response.BadRequest(w, "Missing required fields: sku, name, base_price_clp")
		return
	}

	if err := h.service.CreateProduct(ctx, &product); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Created(w, product)
}

// UpdateProduct handles PUT /api/v1/products/{id}
func (h *ProductHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	var product models.Product
	if err := json.NewDecoder(r.Body).Decode(&product); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	product.ID = id
	product.Name = sanitize.Text(product.Name, 255)
	product.Description = sanitize.Text(product.Description, 2000)
	product.SKU = sanitize.AlphaNum(product.SKU)
	product.Material = sanitize.Text(product.Material, 100)
	product.Color = sanitize.Text(product.Color, 100)

	if err := h.service.UpdateProduct(ctx, &product); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, product)
}

// DeleteProduct handles DELETE /api/v1/products/{id}
func (h *ProductHandler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	if err := h.service.DeleteProduct(ctx, id); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Product deleted successfully"})
}

// UpdateStock handles PATCH /api/v1/products/{id}/stock
func (h *ProductHandler) UpdateStock(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	var req struct {
		Quantity int `json:"quantity"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if err := h.service.UpdateStock(ctx, id, req.Quantity); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Stock updated successfully"})
}

// GetProductPrice handles GET /api/v1/products/{id}/price
func (h *ProductHandler) GetProductPrice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	region := r.URL.Query().Get("region")
	if region == "" {
		region = "SANTIAGO"
	}

	price, multiplier, err := h.service.GetProductPrice(ctx, id, region)
	if err != nil {
		response.InternalError(w, "Failed to get price")
		return
	}

	result := map[string]interface{}{
		"product_id":        id,
		"region":            region,
		"price":             price,
		"demand_multiplier": multiplier,
		"currency":          "CLP",
	}

	response.Success(w, result)
}

// CheckStockAvailability handles POST /api/v1/products/check-stock
// Verifies if requested quantities are available for multiple products
func (h *ProductHandler) CheckStockAvailability(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		Items []struct {
			ProductID int `json:"product_id"`
			Quantity  int `json:"quantity"`
		} `json:"items"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if len(req.Items) == 0 {
		response.BadRequest(w, "No items provided")
		return
	}

	// Check each product's stock
	unavailable := []map[string]interface{}{}
	available := []map[string]interface{}{}

	for _, item := range req.Items {
		if item.ProductID <= 0 || item.Quantity <= 0 {
			continue
		}

		product, err := h.service.GetProduct(ctx, item.ProductID)
		if err != nil {
			unavailable = append(unavailable, map[string]interface{}{
				"product_id": item.ProductID,
				"requested":  item.Quantity,
				"available":  0,
				"reason":     "product_not_found",
			})
			continue
		}

		if product.Stock < item.Quantity {
			unavailable = append(unavailable, map[string]interface{}{
				"product_id":   item.ProductID,
				"product_name": product.Name,
				"requested":    item.Quantity,
				"available":    product.Stock,
				"reason":       "insufficient_stock",
			})
		} else {
			available = append(available, map[string]interface{}{
				"product_id":   item.ProductID,
				"product_name": product.Name,
				"requested":    item.Quantity,
				"available":    product.Stock,
			})
		}
	}

	result := map[string]interface{}{
		"all_available": len(unavailable) == 0,
		"available":     available,
		"unavailable":   unavailable,
	}

	response.Success(w, result)
}

// Admin handlers
func (h *ProductHandler) GetInventoryReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	report, err := h.service.GetInventoryReport(ctx)
	if err != nil {
		response.InternalError(w, "Failed to generate inventory report")
		return
	}

	response.Success(w, report)
}

// Favorites handlers
func (h *ProductHandler) AddToFavorites(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID <= 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	if err := h.service.AddToFavorites(ctx, userID, productID); err != nil {
		response.InternalError(w, "Failed to add to favorites")
		return
	}

	response.Success(w, map[string]string{"message": "Added to favorites"})
}

func (h *ProductHandler) RemoveFromFavorites(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID <= 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	if err := h.service.RemoveFromFavorites(ctx, userID, productID); err != nil {
		response.InternalError(w, "Failed to remove from favorites")
		return
	}

	response.Success(w, map[string]string{"message": "Removed from favorites"})
}

func (h *ProductHandler) GetUserFavorites(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID <= 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	products, err := h.service.GetUserFavorites(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get favorites")
		return
	}

	response.Success(w, products)
}

func (h *ProductHandler) CheckIsFavorite(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID <= 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	isFavorite, err := h.service.IsFavorite(ctx, userID, productID)
	if err != nil {
		response.InternalError(w, "Failed to check favorite status")
		return
	}

	response.Success(w, map[string]bool{"is_favorite": isFavorite})
}
