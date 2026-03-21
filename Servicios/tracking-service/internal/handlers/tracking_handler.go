package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gorilla/mux"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/tracking-service/internal/services"
)

type TrackingHandler struct {
	service *services.TrackingService
}

func NewTrackingHandler(service *services.TrackingService) *TrackingHandler {
	return &TrackingHandler{
		service: service,
	}
}

func (h *TrackingHandler) GetShipment(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	shipment, err := h.service.GetShipment(ctx, id)
	if err != nil {
		response.NotFound(w, "Shipment not found")
		return
	}

	response.Success(w, shipment)
}

func (h *TrackingHandler) GetShipmentByTracking(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	trackingID := vars["tracking_id"]

	if trackingID == "" {
		response.BadRequest(w, "Tracking ID is required")
		return
	}

	shipment, err := h.service.GetShipmentByTrackingID(ctx, trackingID)
	if err != nil {
		response.NotFound(w, "Shipment not found")
		return
	}

	response.Success(w, shipment)
}

func (h *TrackingHandler) UpdateLocation(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	var req struct {
		Latitude  float64 `json:"latitude"`
		Longitude float64 `json:"longitude"`
		Status    string  `json:"status"`
		Notes     string  `json:"notes"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate coordinates
	if req.Latitude < -90 || req.Latitude > 90 || req.Longitude < -180 || req.Longitude > 180 {
		response.BadRequest(w, "Invalid GPS coordinates")
		return
	}

	if req.Status == "" {
		req.Status = "IN_TRANSIT"
	}

	if err := h.service.UpdateLocation(ctx, id, req.Latitude, req.Longitude, req.Status, req.Notes); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]interface{}{
		"message":     "Location updated",
		"shipment_id": id,
		"latitude":    req.Latitude,
		"longitude":   req.Longitude,
		"timestamp":   time.Now().Unix(),
	})
}

func (h *TrackingHandler) GetETA(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	eta, distance, err := h.service.GetETA(ctx, id)
	if err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]interface{}{
		"shipment_id":   id,
		"eta":           eta,
		"eta_unix":      eta.Unix(),
		"distance_km":   distance,
		"calculated_at": time.Now(),
	})
}

func (h *TrackingHandler) GetUpdates(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	updates, err := h.service.GetUpdates(ctx, id)
	if err != nil {
		response.InternalError(w, "Failed to get updates")
		return
	}

	response.Success(w, updates)
}

func (h *TrackingHandler) GetDriverCurrent(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	driverID, err := strconv.Atoi(vars["driver_id"])
	if err != nil {
		response.BadRequest(w, "Invalid driver ID")
		return
	}

	shipment, err := h.service.GetDriverCurrentShipment(ctx, driverID)
	if err != nil {
		response.NotFound(w, "No active shipment for driver")
		return
	}

	response.Success(w, shipment)
}

// Admin handlers
func (h *TrackingHandler) GetAllShipments(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	shipments, err := h.service.GetAllShipments(ctx)
	if err != nil {
		response.InternalError(w, "Failed to get shipments")
		return
	}

	response.Success(w, shipments)
}

func (h *TrackingHandler) AssignDriver(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	shipmentID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	var req struct {
		DriverID int `json:"driver_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.DriverID <= 0 {
		response.BadRequest(w, "Driver ID is required")
		return
	}

	if err := h.service.AssignDriver(ctx, shipmentID, req.DriverID); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Driver assigned successfully"})
}

func (h *TrackingHandler) UpdateShipmentStatus(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	shipmentID, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid shipment ID")
		return
	}

	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.Status == "" {
		response.BadRequest(w, "Status is required")
		return
	}

	if err := h.service.UpdateShipmentStatus(ctx, shipmentID, req.Status); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Shipment status updated"})
}
