package services

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/repository"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/websocket"
)

type TrackingService struct {
	repo  *repository.TrackingRepository
	redis *redis.Client
	hub   *websocket.Hub
}

func NewTrackingService(repo *repository.TrackingRepository, redis *redis.Client, hub *websocket.Hub) *TrackingService {
	return &TrackingService{
		repo:  repo,
		redis: redis,
		hub:   hub,
	}
}

// GetShipment retrieves shipment details with cached location
func (s *TrackingService) GetShipment(ctx context.Context, id int) (*models.Shipment, error) {
	shipment, err := s.repo.GetShipment(ctx, id)
	if err != nil {
		return nil, err
	}

	// Try to get cached location (more recent)
	cachedLocation, _ := s.repo.GetCachedLocation(ctx, id)
	if cachedLocation != nil {
		if lat, ok := cachedLocation["latitude"].(float64); ok {
			shipment.CurrentLat = &lat
		}
		if lng, ok := cachedLocation["longitude"].(float64); ok {
			shipment.CurrentLng = &lng
		}
	}

	return shipment, nil
}

// UpdateLocation updates GPS location and broadcasts to subscribers
func (s *TrackingService) UpdateLocation(ctx context.Context, shipmentID int, lat, lng float64, status, notes string) error {
	// Update in database
	if err := s.repo.UpdateLocation(ctx, shipmentID, lat, lng); err != nil {
		logger.Error("Failed to update location:", err)
		return err
	}

	// Create update record
	update := &models.ShipmentUpdate{
		ShipmentID: shipmentID,
		Latitude:   lat,
		Longitude:  lng,
	}
	if err := s.repo.CreateUpdate(ctx, update); err != nil {
		logger.Error("Failed to create update:", err)
	}

	// Publish to Redis Pub/Sub
	if err := s.repo.PublishLocationUpdate(ctx, shipmentID, lat, lng); err != nil {
		logger.Error("Failed to publish location:", err)
	}

	// Broadcast to WebSocket clients
	s.hub.BroadcastLocation(shipmentID, map[string]interface{}{
		"type":      "location_update",
		"latitude":  lat,
		"longitude": lng,
		"status":    status,
		"timestamp": time.Now().Unix(),
	})

	logger.WithFields(logrus.Fields{
		"shipment_id": shipmentID,
		"latitude":    lat,
		"longitude":   lng,
	}).Info("Location updated and broadcasted")

	return nil
}

// GetETA calculates estimated time of arrival
func (s *TrackingService) GetETA(ctx context.Context, shipmentID int) (time.Time, float64, error) {
	shipment, err := s.repo.GetShipment(ctx, shipmentID)
	if err != nil {
		return time.Time{}, 0, err
	}

	if shipment.CurrentLat == nil || shipment.CurrentLng == nil {
		return time.Time{}, 0, fmt.Errorf("no current location available")
	}

	// Get destination from order (simplified - in production, query orders table)
	// For now, use dummy destination
	destLat := -33.4489
	destLng := -70.6693

	// Calculate distance (Haversine formula)
	distance := haversineDistance(*shipment.CurrentLat, *shipment.CurrentLng, destLat, destLng)

	// Simple ETA: distance / average_speed (30 km/h in city)
	averageSpeed := 30.0 // km/h
	hours := distance / averageSpeed
	eta := time.Now().Add(time.Duration(hours * float64(time.Hour)))

	return eta, distance, nil
}

// GetUpdates retrieves shipment update history
func (s *TrackingService) GetUpdates(ctx context.Context, shipmentID int) ([]models.ShipmentUpdate, error) {
	return s.repo.GetUpdates(ctx, shipmentID)
}

// GetDriverCurrentShipment gets the active delivery for a driver
func (s *TrackingService) GetDriverCurrentShipment(ctx context.Context, driverID int) (*models.Shipment, error) {
	return s.repo.GetDriverCurrentShipment(ctx, driverID)
}

// StartLocationSubscriber subscribes to Redis Pub/Sub for location updates
func (s *TrackingService) StartLocationSubscriber() {
	ctx := context.Background()
	pubsub := s.redis.PSubscribe(ctx, "tracking:*")
	defer pubsub.Close()

	logger.Info("Location subscriber started")

	ch := pubsub.Channel()
	for msg := range ch {
		var location map[string]interface{}
		if err := json.Unmarshal([]byte(msg.Payload), &location); err != nil {
			logger.Error("Failed to unmarshal location update:", err)
			continue
		}

		// Safely extract shipment_id
		shipmentIDVal, ok := location["shipment_id"].(float64)
		if !ok {
			logger.Error("Invalid shipment_id in location update")
			continue
		}
		shipmentID := int(shipmentIDVal)

		// Broadcast to WebSocket clients
		s.hub.BroadcastLocation(shipmentID, map[string]interface{}{
			"type":      "location_update",
			"latitude":  location["latitude"],
			"longitude": location["longitude"],
			"timestamp": location["timestamp"],
		})
	}
}

// haversineDistance calculates distance between two GPS coordinates in km
func haversineDistance(lat1, lng1, lat2, lng2 float64) float64 {
	const earthRadius = 6371 // km

	dLat := toRadians(lat2 - lat1)
	dLng := toRadians(lng2 - lng1)

	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(toRadians(lat1))*math.Cos(toRadians(lat2))*
			math.Sin(dLng/2)*math.Sin(dLng/2)

	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))

	return earthRadius * c
}

func toRadians(deg float64) float64 {
	return deg * math.Pi / 180
}

// Admin operations
func (s *TrackingService) GetAllShipments(ctx context.Context) ([]*models.Shipment, error) {
	return s.repo.GetAllShipments(ctx)
}

func (s *TrackingService) AssignDriver(ctx context.Context, shipmentID, driverID int) error {
	if driverID <= 0 {
		return fmt.Errorf("invalid driver ID")
	}
	return s.repo.AssignDriver(ctx, shipmentID, driverID)
}

func (s *TrackingService) UpdateShipmentStatus(ctx context.Context, shipmentID int, status string) error {
	normalizedStatus := strings.ToUpper(strings.TrimSpace(status))
	if normalizedStatus != "PENDING" &&
		normalizedStatus != "DISPATCHED" &&
		normalizedStatus != "IN_TRANSIT" &&
		normalizedStatus != "DELIVERED" &&
		normalizedStatus != "FAILED" {
		return fmt.Errorf("invalid shipment status: %s", status)
	}

	if err := s.repo.UpdateShipmentStatus(ctx, shipmentID, normalizedStatus); err != nil {
		return err
	}

	if email, orderNumber, err := s.repo.GetShipmentNotificationData(ctx, shipmentID); err == nil && email != "" {
		s.enqueueEmailNotification(ctx, email,
			fmt.Sprintf("Actualización de envío de orden #%s", orderNumber),
			fmt.Sprintf("Tu envío de la orden #%s cambió a estado: %s", orderNumber, normalizedStatus),
		)
	}

	return nil
}

func (s *TrackingService) GetShipmentByTrackingID(ctx context.Context, trackingID string) (*models.Shipment, error) {
	return s.repo.GetShipmentByTrackingID(ctx, trackingID)
}

func (s *TrackingService) enqueueEmailNotification(ctx context.Context, to, subject, body string) {
	payload := map[string]interface{}{
		"type":     "email",
		"to":       to,
		"subject":  subject,
		"body":     body,
		"priority": "normal",
	}

	data, err := json.Marshal(payload)
	if err != nil {
		logger.Error("Failed to marshal tracking notification payload:", err)
		return
	}

	if err := s.redis.LPush(ctx, "notifications:queue", data).Err(); err != nil {
		logger.Error("Failed to enqueue tracking notification:", err)
	}
}
