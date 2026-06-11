package models

import (
	"time"
)

// User represents a user in the system
type User struct {
	ID                   int        `json:"id"`
	Email                string     `json:"email"`
	PasswordHash         string     `json:"-"`
	Role                 string     `json:"role"`
	FirstName            string     `json:"first_name"`
	LastName             string     `json:"last_name"`
	Phone                *string    `json:"phone,omitempty"`
	Address              *string    `json:"address,omitempty"`
	City                 string     `json:"city"`
	Region               string     `json:"region"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
	LastPing             *time.Time `json:"last_ping,omitempty"`
	ActiveShipmentsCount int        `json:"active_shipments_count,omitempty"`
}

// Product represents a product in the catalog
type Product struct {
	ID           int       `json:"id"`
	SKU          string    `json:"sku"`
	Name         string    `json:"name"`
	Description  string    `json:"description"`
	BasePriceCLP float64   `json:"base_price_clp"`
	Stock        int       `json:"stock"`
	Material     string    `json:"material"`
	Capacity     int       `json:"capacity"`
	Color        string    `json:"color"`
	Images       []string  `json:"images"`
	Rating       float64   `json:"rating"`
	Reviews      int       `json:"reviews"`
	Weight       *float64  `json:"weight,omitempty"`
	Height       *float64  `json:"height,omitempty"`
	Width        *float64  `json:"width,omitempty"`
	Length       *float64  `json:"length,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// Order represents an order
type Order struct {
	ID                int        `json:"id"`
	UserID            int        `json:"user_id"`
	OrderNumber       string     `json:"order_number"`
	Status            string     `json:"status"`
	CurrencyCode      string     `json:"currency_code"`
	TotalAmount       float64    `json:"total_amount"`
	ShippingCost      float64    `json:"shipping_cost"`
	TaxAmount         float64    `json:"tax_amount"`
	DiscountAmount    float64    `json:"discount_amount"`
	CouponCode        *string    `json:"coupon_code,omitempty"`
	PaymentID         *string    `json:"payment_id,omitempty"`
	PaymentStatus     string     `json:"payment_status"`
	Region            string     `json:"region"`
	DeliveryAddress   string     `json:"delivery_address,omitempty"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
	EstimatedDelivery *time.Time `json:"estimated_delivery,omitempty"`
	LockedAt          *time.Time `json:"locked_at,omitempty"`
}

// OrderItem represents an item in an order
type OrderItem struct {
	ID        int     `json:"id"`
	OrderID   int     `json:"order_id"`
	ProductID int     `json:"product_id"`
	Quantity  int     `json:"quantity"`
	UnitPrice float64 `json:"unit_price"`
	Subtotal  float64 `json:"subtotal"`
}

// Coupon represents a discount coupon
type Coupon struct {
	ID                int        `json:"id"`
	Code              string     `json:"code"`
	DiscountType      string     `json:"discount_type"`
	DiscountValue     float64    `json:"discount_value"`
	TargetMaterial    *string    `json:"target_material,omitempty"`
	MinPurchaseAmount float64    `json:"min_purchase_amount"`
	MaxDiscountAmount *float64   `json:"max_discount_amount,omitempty"`
	UsageLimit        *int       `json:"usage_limit,omitempty"`
	UsedCount         int        `json:"used_count"`
	IsActive          bool       `json:"is_active"`
	IsPublic          bool       `json:"is_public"`
	ValidFrom         time.Time  `json:"valid_from"`
	ValidUntil        *time.Time `json:"valid_until,omitempty"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
}

// CouponUsage represents usage tracking
type CouponUsage struct {
	ID              int       `json:"id"`
	CouponID        int       `json:"coupon_id"`
	UserID          int       `json:"user_id"`
	OrderID         int       `json:"order_id"`
	DiscountApplied float64   `json:"discount_applied"`
	UsedAt          time.Time `json:"used_at"`
}

// Shipment represents a shipment
type Shipment struct {
	ID             int        `json:"id"`
	TrackingID     string     `json:"tracking_id"`
	OrderID        int        `json:"order_id"`
	DriverID       *int       `json:"driver_id,omitempty"`
	Status         string     `json:"status"`
	CurrentLat     *float64   `json:"current_lat,omitempty"`
	CurrentLng     *float64   `json:"current_lng,omitempty"`
	DestLat        float64    `json:"dest_lat"`
	DestLng        float64    `json:"dest_lng"`
	EstimatedETA   *time.Time `json:"estimated_eta,omitempty"`
	ActualDelivery *time.Time `json:"actual_delivery,omitempty"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

// ShipmentUpdate represents a GPS update
type ShipmentUpdate struct {
	ID         int       `json:"id"`
	ShipmentID int       `json:"shipment_id"`
	Latitude   float64   `json:"latitude"`
	Longitude  float64   `json:"longitude"`
	Accuracy   *float64  `json:"accuracy,omitempty"`
	Speed      *float64  `json:"speed,omitempty"`
	Heading    *int      `json:"heading,omitempty"`
	Timestamp  time.Time `json:"timestamp"`
}

// DynamicPrice represents dynamic pricing
type DynamicPrice struct {
	ID               int       `json:"id"`
	ProductID        int       `json:"product_id"`
	Region           string    `json:"region"`
	BasePrice        float64   `json:"base_price"`
	AdjustedPrice    float64   `json:"adjusted_price"`
	DemandMultiplier float64   `json:"demand_multiplier"`
	StockLevel       int       `json:"stock_level"`
	IsActive         bool      `json:"is_active"`
	ValidFrom        time.Time `json:"valid_from"`
	ValidUntil       time.Time `json:"valid_until"`
	Reason           string    `json:"reason"`
	CreatedAt        time.Time `json:"created_at"`
}
