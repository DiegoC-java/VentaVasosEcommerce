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

type TrackingRepository struct {
	db    *pgxpool.Pool
	redis *redis.Client
}

func NewTrackingRepository(db *pgxpool.Pool, redis *redis.Client) *TrackingRepository {
	return &TrackingRepository{
		db:    db,
		redis: redis,
	}
}

// GetShipment retrieves shipment details
func (r *TrackingRepository) GetShipment(ctx context.Context, id int) (*models.Shipment, error) {
	query := `
		SELECT id, order_id, driver_id, status, current_lat, current_lng,
		       estimated_eta, actual_delivery, created_at, updated_at
		FROM logistics.shipments
		WHERE id = $1
	`
	var shipment models.Shipment
	err := r.db.QueryRow(ctx, query, id).Scan(
		&shipment.ID,
		&shipment.OrderID,
		&shipment.DriverID,
		&shipment.Status,
		&shipment.CurrentLat,
		&shipment.CurrentLng,
		&shipment.EstimatedETA,
		&shipment.ActualDelivery,
		&shipment.CreatedAt,
		&shipment.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &shipment, nil
}

// CreateUpdate inserts a new shipment update
func (r *TrackingRepository) CreateUpdate(ctx context.Context, update *models.ShipmentUpdate) error {
	query := `
		INSERT INTO logistics.shipment_updates (shipment_id, latitude, longitude)
		VALUES ($1, $2, $3)
		RETURNING id, timestamp
	`
	return r.db.QueryRow(ctx, query,
		update.ShipmentID,
		update.Latitude,
		update.Longitude,
	).Scan(&update.ID, &update.Timestamp)
}

// GetUpdates retrieves all updates for a shipment
func (r *TrackingRepository) GetUpdates(ctx context.Context, shipmentID int) ([]models.ShipmentUpdate, error) {
	query := `
		SELECT id, shipment_id, latitude, longitude, timestamp
		FROM logistics.shipment_updates
		WHERE shipment_id = $1
		ORDER BY timestamp DESC
	`
	rows, err := r.db.Query(ctx, query, shipmentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var updates []models.ShipmentUpdate
	for rows.Next() {
		var update models.ShipmentUpdate
		if err := rows.Scan(
			&update.ID,
			&update.ShipmentID,
			&update.Latitude,
			&update.Longitude,
			&update.Timestamp,
		); err != nil {
			return nil, err
		}
		updates = append(updates, update)
	}

	return updates, nil
}

// UpdateLocation updates shipment location and caches in Redis
func (r *TrackingRepository) UpdateLocation(ctx context.Context, shipmentID int, lat, lng float64) error {
	query := `
		UPDATE logistics.shipments
		SET current_lat = $1, current_lng = $2, updated_at = NOW()
		WHERE id = $3
	`
	if _, err := r.db.Exec(ctx, query, lat, lng, shipmentID); err != nil {
		return err
	}

	// Cache in Redis with 5-minute expiry
	location := map[string]interface{}{
		"shipment_id": shipmentID,
		"latitude":    lat,
		"longitude":   lng,
		"timestamp":   time.Now().Unix(),
	}

	data, err := json.Marshal(location)
	if err != nil {
		return err
	}

	key := fmt.Sprintf("location:%d", shipmentID)
	return r.redis.Set(ctx, key, data, 5*time.Minute).Err()
}

// GetCachedLocation retrieves cached location from Redis
func (r *TrackingRepository) GetCachedLocation(ctx context.Context, shipmentID int) (map[string]interface{}, error) {
	key := fmt.Sprintf("location:%d", shipmentID)
	data, err := r.redis.Get(ctx, key).Result()
	if err == redis.Nil {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	var location map[string]interface{}
	if err := json.Unmarshal([]byte(data), &location); err != nil {
		return nil, err
	}

	return location, nil
}

// GetDriverCurrentShipment retrieves the active shipment for a driver
func (r *TrackingRepository) GetDriverCurrentShipment(ctx context.Context, driverID int) (*models.Shipment, error) {
	query := `
		SELECT id, order_id, driver_id, status, current_lat, current_lng,
		       estimated_eta, created_at, updated_at
		FROM logistics.shipments
		WHERE driver_id = $1 AND status IN ('DISPATCHED', 'IN_TRANSIT')
		ORDER BY created_at DESC
		LIMIT 1
	`
	var shipment models.Shipment
	err := r.db.QueryRow(ctx, query, driverID).Scan(
		&shipment.ID,
		&shipment.OrderID,
		&shipment.DriverID,
		&shipment.Status,
		&shipment.CurrentLat,
		&shipment.CurrentLng,
		&shipment.EstimatedETA,
		&shipment.CreatedAt,
		&shipment.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &shipment, nil
}

// PublishLocationUpdate publishes location to Redis Pub/Sub
func (r *TrackingRepository) PublishLocationUpdate(ctx context.Context, shipmentID int, lat, lng float64) error {
	message := map[string]interface{}{
		"shipment_id": shipmentID,
		"latitude":    lat,
		"longitude":   lng,
		"timestamp":   time.Now().Unix(),
	}

	data, err := json.Marshal(message)
	if err != nil {
		return err
	}

	channel := fmt.Sprintf("tracking:%d", shipmentID)
	return r.redis.Publish(ctx, channel, data).Err()
}

// Admin operations
func (r *TrackingRepository) GetAllShipments(ctx context.Context) ([]*models.Shipment, error) {
	query := `
		SELECT id, order_id, driver_id, status, current_lat, current_lng,
		       estimated_eta, actual_delivery, created_at, updated_at
		FROM logistics.shipments
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	shipments := make([]*models.Shipment, 0)
	for rows.Next() {
		shipment := &models.Shipment{}

		// Use nullable types for optional fields
		var driverID *int
		var currentLat, currentLng *float64
		var estimatedETA, actualDelivery *time.Time

		err := rows.Scan(
			&shipment.ID,
			&shipment.OrderID,
			&driverID,
			&shipment.Status,
			&currentLat,
			&currentLng,
			&estimatedETA,
			&actualDelivery,
			&shipment.CreatedAt,
			&shipment.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}

		// Assign nullable fields
		shipment.DriverID = driverID
		shipment.CurrentLat = currentLat
		shipment.CurrentLng = currentLng
		shipment.EstimatedETA = estimatedETA
		shipment.ActualDelivery = actualDelivery

		shipments = append(shipments, shipment)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return shipments, nil
}

func (r *TrackingRepository) AssignDriver(ctx context.Context, shipmentID, driverID int) error {
	query := `
		UPDATE logistics.shipments
		SET driver_id = $1, status = 'DISPATCHED', updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, driverID, shipmentID)
	return err
}

func (r *TrackingRepository) UpdateShipmentStatus(ctx context.Context, shipmentID int, status string) error {
	query := `
		UPDATE logistics.shipments
		SET status = $1, updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, status, shipmentID)
	return err
}

func (r *TrackingRepository) GetShipmentNotificationData(ctx context.Context, shipmentID int) (string, string, error) {
	query := `
		SELECT u.email, o.order_number
		FROM logistics.shipments s
		JOIN public.orders o ON o.id = s.order_id
		JOIN public.users u ON u.id = o.user_id
		WHERE s.id = $1
	`

	var email, orderNumber string
	if err := r.db.QueryRow(ctx, query, shipmentID).Scan(&email, &orderNumber); err != nil {
		return "", "", err
	}

	return email, orderNumber, nil
}

func (r *TrackingRepository) GetShipmentByTrackingID(ctx context.Context, trackingID string) (*models.Shipment, error) {
	query := `
		SELECT id, tracking_id, order_id, driver_id, status, current_lat, current_lng,
		       dest_lat, dest_lng, estimated_eta, actual_delivery, created_at, updated_at
		FROM logistics.shipments
		WHERE tracking_id = $1
	`
	var shipment models.Shipment
	err := r.db.QueryRow(ctx, query, trackingID).Scan(
		&shipment.ID,
		&shipment.TrackingID,
		&shipment.OrderID,
		&shipment.DriverID,
		&shipment.Status,
		&shipment.CurrentLat,
		&shipment.CurrentLng,
		&shipment.DestLat,
		&shipment.DestLng,
		&shipment.EstimatedETA,
		&shipment.ActualDelivery,
		&shipment.CreatedAt,
		&shipment.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &shipment, nil
}
