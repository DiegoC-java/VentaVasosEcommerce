package websocket

import (
	"encoding/json"
	"sync"

	"github.com/gorilla/websocket"
	"github.com/sirupsen/logrus"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
)

type Client struct {
	Conn       *websocket.Conn
	Send       chan []byte
	ShipmentID int
}

type Hub struct {
	clients    map[int]map[*Client]bool // shipmentID -> clients
	register   chan *Client
	unregister chan *Client
	broadcast  chan *BroadcastMessage
	mu         sync.RWMutex
	running    bool
}

type BroadcastMessage struct {
	ShipmentID int
	Data       interface{}
}

func NewHub() *Hub {
	return &Hub{
		clients:    make(map[int]map[*Client]bool),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		broadcast:  make(chan *BroadcastMessage, 256),
		running:    true,
	}
}

func (h *Hub) Run() {
	for h.running {
		select {
		case client := <-h.register:
			h.registerClient(client)
		case client := <-h.unregister:
			h.unregisterClient(client)
		case message := <-h.broadcast:
			h.broadcastToShipment(message)
		}
	}
}

func (h *Hub) Stop() {
	h.running = false
	close(h.register)
	close(h.unregister)
	close(h.broadcast)
}

func (h *Hub) registerClient(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.clients[client.ShipmentID] == nil {
		h.clients[client.ShipmentID] = make(map[*Client]bool)
	}
	h.clients[client.ShipmentID][client] = true

	logger.WithFields(logrus.Fields{
		"shipment_id": client.ShipmentID,
		"total":       len(h.clients[client.ShipmentID]),
	}).Info("Client registered")
}

func (h *Hub) unregisterClient(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if clients, ok := h.clients[client.ShipmentID]; ok {
		if _, ok := clients[client]; ok {
			delete(clients, client)
			close(client.Send)

			if len(clients) == 0 {
				delete(h.clients, client.ShipmentID)
			}

			logger.WithFields(logrus.Fields{
				"shipment_id": client.ShipmentID,
			}).Info("Client unregistered")
		}
	}
}

func (h *Hub) broadcastToShipment(message *BroadcastMessage) {
	h.mu.RLock()
	clients := h.clients[message.ShipmentID]
	h.mu.RUnlock()

	if clients == nil {
		return
	}

	data, err := json.Marshal(message.Data)
	if err != nil {
		logger.Error("Failed to marshal broadcast message:", err)
		return
	}

	for client := range clients {
		select {
		case client.Send <- data:
		default:
			h.unregisterClient(client)
		}
	}

	logger.WithFields(logrus.Fields{
		"shipment_id": message.ShipmentID,
		"clients":     len(clients),
	}).Debug("Broadcast sent")
}

func (h *Hub) BroadcastLocation(shipmentID int, data interface{}) {
	h.broadcast <- &BroadcastMessage{
		ShipmentID: shipmentID,
		Data:       data,
	}
}

// Register adds a client to the hub
func (h *Hub) Register(client *Client) {
	h.register <- client
}

// Unregister removes a client from the hub
func (h *Hub) Unregister(client *Client) {
	h.unregister <- client
}
