package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/gorilla/mux"
	"github.com/jackc/pgx/v5"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/order-service/internal/services"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/models"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
	"github.com/xuri/excelize/v2"
)

type OrderHandler struct {
	service *services.OrderService
}

func NewOrderHandler(service *services.OrderService) *OrderHandler {
	return &OrderHandler{
		service: service,
	}
}

func (h *OrderHandler) GetCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	cart, err := h.service.GetCart(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get cart")
		return
	}

	response.Success(w, cart)
}

func (h *OrderHandler) AddToCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		ProductID int     `json:"product_id"`
		Quantity  int     `json:"quantity"`
		Price     float64 `json:"price"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	// Validate required fields
	if req.ProductID <= 0 || req.Quantity <= 0 || req.Price <= 0 {
		response.BadRequest(w, "Invalid product_id, quantity or price")
		return
	}

	if err := h.service.AddToCart(ctx, userID, req.ProductID, req.Quantity, req.Price); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Added to cart"})
}

func (h *OrderHandler) ClearCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	if err := h.service.ClearCart(ctx, userID); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Cart cleared"})
}

func (h *OrderHandler) RemoveFromCart(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}
	vars := mux.Vars(r)

	productID, err := strconv.Atoi(vars["product_id"])
	if err != nil {
		response.BadRequest(w, "Invalid product ID")
		return
	}

	if err := h.service.RemoveFromCart(ctx, userID, productID); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Removed from cart"})
}

func (h *OrderHandler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		DeliveryAddress string  `json:"delivery_address"`
		Latitude        float64 `json:"latitude"`
		Longitude       float64 `json:"longitude"`
		CouponCode      string  `json:"coupon_code"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.DeliveryAddress == "" || req.Latitude == 0 || req.Longitude == 0 {
		response.BadRequest(w, "Missing required fields: delivery_address, latitude, longitude")
		return
	}

	order, err := h.service.CreateOrder(ctx, userID, req.DeliveryAddress, req.Latitude, req.Longitude, req.CouponCode)
	if err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Created(w, order)
}

func (h *OrderHandler) GetOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	callerID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || callerID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}
	callerRole := r.Header.Get("X-User-Role")

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	order, items, err := h.service.GetOrder(ctx, id)
	if err != nil {
		if err == pgx.ErrNoRows {
			response.NotFound(w, "Order not found")
		} else {
			response.InternalError(w, "Failed to get order")
		}
		return
	}

	if callerRole != "ADMIN" && order.UserID != callerID {
		response.Forbidden(w, "Access denied")
		return
	}

	result := map[string]interface{}{
		"order": order,
		"items": items,
	}

	response.Success(w, result)
}

func (h *OrderHandler) GetUserOrders(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	callerID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || callerID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}
	callerRole := r.Header.Get("X-User-Role")

	vars := mux.Vars(r)
	userID, err := strconv.Atoi(vars["user_id"])
	if err != nil {
		response.BadRequest(w, "Invalid user ID")
		return
	}

	if callerRole != "ADMIN" && userID != callerID {
		response.Forbidden(w, "Access denied")
		return
	}

	orders, err := h.service.GetUserOrders(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get orders")
		return
	}

	response.Success(w, orders)
}

func (h *OrderHandler) GetMyOrders(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	orders, err := h.service.GetUserOrders(ctx, userID)
	if err != nil {
		response.InternalError(w, "Failed to get orders")
		return
	}

	response.Success(w, orders)
}

func (h *OrderHandler) ProcessPayment(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		PaymentMethod string `json:"payment_method"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	paymentURL, err := h.service.ProcessPayment(ctx, id, req.PaymentMethod)
	if err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{
		"payment_url": paymentURL,
		"status":      "redirect_required",
	})
}

func (h *OrderHandler) WebpayWebhook(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		OrderNumber string `json:"order_number"`
		Status      string `json:"status"`
		Signature   string `json:"signature"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid webhook payload")
		return
	}

	if err := h.service.HandleWebpayWebhook(ctx, req.OrderNumber, req.Status); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Webhook processed"})
}

// Admin handlers
func (h *OrderHandler) GetAllOrders(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// Parse pagination parameters
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit < 1 || limit > 100 {
		limit = 50
	}

	// Get filters
	status := r.URL.Query().Get("status")

	orders, total, err := h.service.GetAllOrdersPaginated(ctx, page, limit, status)
	if err != nil {
		response.InternalError(w, "Failed to get orders")
		return
	}

	response.WithPagination(w, orders, page, limit, total)
}

func (h *OrderHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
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

	if err := h.service.UpdateOrderStatus(ctx, id, req.Status); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Order status updated"})
}

func (h *OrderHandler) UpdatePaymentStatus(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		PaymentStatus string `json:"payment_status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.PaymentStatus == "" {
		response.BadRequest(w, "Payment status is required")
		return
	}

	if err := h.service.UpdatePaymentStatus(ctx, id, req.PaymentStatus); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Payment status updated"})
}

func (h *OrderHandler) UpdateOrderAdmin(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		DeliveryAddress string `json:"delivery_address"`
		Region          string `json:"region"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if err := h.service.UpdateOrderAdmin(ctx, id, req.DeliveryAddress, req.Region); err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Order updated successfully"})
}

func (h *OrderHandler) DeleteOrderAdmin(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	if err := h.service.DeleteOrderAdmin(ctx, id); err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Order deleted successfully"})
}

func (h *OrderHandler) CreateManualOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		UserID          int    `json:"user_id"`
		DeliveryAddress string `json:"delivery_address"`
		Region          string `json:"region"`
		Items           []struct {
			SKU       string   `json:"sku"`
			Quantity  int      `json:"quantity"`
			UnitPrice *float64 `json:"unit_price"`
		} `json:"items"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	items := make([]services.ManualOrderItemInput, 0, len(req.Items))
	for _, it := range req.Items {
		items = append(items, services.ManualOrderItemInput{
			SKU:       it.SKU,
			Quantity:  it.Quantity,
			UnitPrice: it.UnitPrice,
		})
	}

	order, err := h.service.CreateManualOrder(ctx, req.UserID, req.DeliveryAddress, req.Region, items)
	if err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	response.Created(w, order)
}

func (h *OrderHandler) GetSalesReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// Parse query parameters for date range
	period := r.URL.Query().Get("period")
	startDateStr := r.URL.Query().Get("start_date")
	endDateStr := r.URL.Query().Get("end_date")

	var startDate, endDate time.Time
	var err error

	if startDateStr != "" {
		startDate, err = time.Parse("2006-01-02", startDateStr)
		if err != nil {
			response.BadRequest(w, "Invalid start_date format (use YYYY-MM-DD)")
			return
		}
	}

	if endDateStr != "" {
		endDate, err = time.Parse("2006-01-02", endDateStr)
		if err != nil {
			response.BadRequest(w, "Invalid end_date format (use YYYY-MM-DD)")
			return
		}
	}

	if startDateStr == "" && endDateStr == "" {
		now := time.Now()
		endDate = now
		switch period {
		case "daily":
			startDate = now.AddDate(0, 0, -1)
		case "weekly":
			startDate = now.AddDate(0, 0, -7)
		case "yearly":
			startDate = now.AddDate(-1, 0, 0)
		default:
			startDate = now.AddDate(0, -1, 0)
			period = "monthly"
		}
	}

	report, err := h.service.GetSalesReport(ctx, startDate, endDate)
	if err != nil {
		response.InternalError(w, "Failed to generate sales report")
		return
	}

	if period != "" {
		report["period"] = period
	}

	response.Success(w, report)
}

func (h *OrderHandler) CancelOrder(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		response.BadRequest(w, "Invalid order ID")
		return
	}

	var req struct {
		Reason string `json:"reason"`
	}
	_ = json.NewDecoder(r.Body).Decode(&req)

	if err := h.service.CancelOrder(ctx, id, req.Reason); err != nil {
		response.InternalError(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Order cancelled successfully"})
}

// statusColor maps order status to a hex fill color for Excel rows.
func statusColor(status string) string {
	switch status {
	case "DELIVERED":
		return "C6EFCE" // verde claro
	case "CONFIRMED", "IN_TRANSIT", "DISPATCHED":
		return "FFEB9C" // amarillo claro
	case "CANCELLED":
		return "FFC7CE" // rojo claro
	default:
		return "FFFFFF"
	}
}

// paymentColor maps payment status to fill color.
func paymentColor(ps string) string {
	switch ps {
	case "APPROVED":
		return "C6EFCE"
	case "PENDING":
		return "FFEB9C"
	case "REJECTED", "CANCELLED":
		return "FFC7CE"
	default:
		return "FFFFFF"
	}
}

func (h *OrderHandler) ExportOrdersCSV(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	orders, err := h.service.GetAllOrders(ctx)
	if err != nil {
		response.InternalError(w, "Failed to export orders")
		return
	}

	f := excelize.NewFile()
	defer f.Close()

	sheet := "Órdenes"
	f.SetSheetName("Sheet1", sheet)

	// ── Estilos ────────────────────────────────────────────────────────────────

	// Encabezado oscuro (color brand ChaKana Glass)
	headerStyle, _ := f.NewStyle(&excelize.Style{
		Fill: excelize.Fill{Type: "pattern", Color: []string{"1A1A2E"}, Pattern: 1},
		Font: &excelize.Font{Bold: true, Color: "E2B04A", Size: 12, Family: "Arial"},
		Alignment: &excelize.Alignment{
			Horizontal: "center", Vertical: "center", WrapText: true,
		},
		Border: []excelize.Border{
			{Type: "bottom", Color: "E2B04A", Style: 2},
		},
	})

	// Celda normal
	normalStyle, _ := f.NewStyle(&excelize.Style{
		Font:      &excelize.Font{Family: "Arial", Size: 10, Color: "374151"},
		Alignment: &excelize.Alignment{Horizontal: "left", Vertical: "center"},
		Border: []excelize.Border{
			{Type: "bottom", Color: "E5E7EB", Style: 1},
			{Type: "right", Color: "E5E7EB", Style: 1},
		},
	})

	// Celda numérica (moneda)
	moneyStyle, _ := f.NewStyle(&excelize.Style{
		Font:         &excelize.Font{Family: "Arial", Size: 10, Color: "1F2937"},
		Alignment:    &excelize.Alignment{Horizontal: "right", Vertical: "center"},
		NumFmt:       177, // formato número con separador de miles
		Border: []excelize.Border{
			{Type: "bottom", Color: "E5E7EB", Style: 1},
			{Type: "right", Color: "E5E7EB", Style: 1},
		},
	})

	// Estilo de totales
	totalStyle, _ := f.NewStyle(&excelize.Style{
		Fill: excelize.Fill{Type: "pattern", Color: []string{"1A1A2E"}, Pattern: 1},
		Font: &excelize.Font{Bold: true, Color: "E2B04A", Size: 11, Family: "Arial"},
		Alignment: &excelize.Alignment{Horizontal: "right", Vertical: "center"},
		Border: []excelize.Border{
			{Type: "top", Color: "E2B04A", Style: 2},
		},
	})

	totalLabelStyle, _ := f.NewStyle(&excelize.Style{
		Fill: excelize.Fill{Type: "pattern", Color: []string{"1A1A2E"}, Pattern: 1},
		Font: &excelize.Font{Bold: true, Color: "E2B04A", Size: 11, Family: "Arial"},
		Alignment: &excelize.Alignment{Horizontal: "left", Vertical: "center"},
		Border: []excelize.Border{
			{Type: "top", Color: "E2B04A", Style: 2},
		},
	})

	// ── Título del reporte ─────────────────────────────────────────────────────
	f.MergeCell(sheet, "A1", "H1")
	f.SetCellValue(sheet, "A1", fmt.Sprintf("ChaKana Glass · Reporte de Órdenes · %s", time.Now().Format("02/01/2006 15:04")))
	titleStyle, _ := f.NewStyle(&excelize.Style{
		Fill: excelize.Fill{Type: "pattern", Color: []string{"0F3460"}, Pattern: 1},
		Font: &excelize.Font{Bold: true, Color: "E2B04A", Size: 14, Family: "Arial"},
		Alignment: &excelize.Alignment{Horizontal: "center", Vertical: "center"},
	})
	f.SetCellStyle(sheet, "A1", "H1", titleStyle)
	f.SetRowHeight(sheet, 1, 36)

	// ── Encabezados ────────────────────────────────────────────────────────────
	headers := []string{"ID", "Número de Orden", "Usuario ID", "Total (CLP)", "Estado", "Estado Pago", "Región", "Fecha"}
	cols := []string{"A", "B", "C", "D", "E", "F", "G", "H"}
	for i, h := range headers {
		cell := cols[i] + "2"
		f.SetCellValue(sheet, cell, h)
		f.SetCellStyle(sheet, cell, cell, headerStyle)
	}
	f.SetRowHeight(sheet, 2, 28)

	// ── Filas de datos ─────────────────────────────────────────────────────────
	var totalRevenue float64
	for idx, order := range orders {
		row := idx + 3
		rowStr := strconv.Itoa(row)

		rowFillHex := statusColor(order.Status)
		rowFillStyle, _ := f.NewStyle(&excelize.Style{
			Fill: excelize.Fill{Type: "pattern", Color: []string{rowFillHex}, Pattern: 1},
			Font: &excelize.Font{Family: "Arial", Size: 10, Color: "374151"},
			Alignment: &excelize.Alignment{Horizontal: "left", Vertical: "center"},
			Border: []excelize.Border{
				{Type: "bottom", Color: "E5E7EB", Style: 1},
				{Type: "right", Color: "E5E7EB", Style: 1},
			},
		})

		payFillHex := paymentColor(order.PaymentStatus)
		payFillStyle, _ := f.NewStyle(&excelize.Style{
			Fill: excelize.Fill{Type: "pattern", Color: []string{payFillHex}, Pattern: 1},
			Font: &excelize.Font{Family: "Arial", Size: 10, Color: "374151"},
			Alignment: &excelize.Alignment{Horizontal: "center", Vertical: "center"},
			Border: []excelize.Border{
				{Type: "bottom", Color: "E5E7EB", Style: 1},
				{Type: "right", Color: "E5E7EB", Style: 1},
			},
		})

		moneyFillStyle, _ := f.NewStyle(&excelize.Style{
			Fill: excelize.Fill{Type: "pattern", Color: []string{rowFillHex}, Pattern: 1},
			Font: &excelize.Font{Family: "Arial", Size: 10, Bold: true, Color: "1F2937"},
			Alignment: &excelize.Alignment{Horizontal: "right", Vertical: "center"},
			Border: []excelize.Border{
				{Type: "bottom", Color: "E5E7EB", Style: 1},
				{Type: "right", Color: "E5E7EB", Style: 1},
			},
			CustomNumFmt: func() *string { s := `#,##0`; return &s }(),
		})

		_ = normalStyle
		_ = moneyStyle

		f.SetCellValue(sheet, "A"+rowStr, order.ID)
		f.SetCellValue(sheet, "B"+rowStr, order.OrderNumber)
		f.SetCellValue(sheet, "C"+rowStr, order.UserID)
		f.SetCellValue(sheet, "D"+rowStr, order.TotalAmount)
		f.SetCellValue(sheet, "E"+rowStr, order.Status)
		f.SetCellValue(sheet, "F"+rowStr, order.PaymentStatus)
		f.SetCellValue(sheet, "G"+rowStr, order.Region)
		f.SetCellValue(sheet, "H"+rowStr, order.CreatedAt.Format("02/01/2006 15:04"))

		f.SetCellStyle(sheet, "A"+rowStr, "C"+rowStr, rowFillStyle)
		f.SetCellStyle(sheet, "D"+rowStr, "D"+rowStr, moneyFillStyle)
		f.SetCellStyle(sheet, "E"+rowStr, "E"+rowStr, rowFillStyle)
		f.SetCellStyle(sheet, "F"+rowStr, "F"+rowStr, payFillStyle)
		f.SetCellStyle(sheet, "G"+rowStr, "H"+rowStr, rowFillStyle)
		f.SetRowHeight(sheet, row, 22)

		totalRevenue += order.TotalAmount
	}

	// ── Fila de totales ────────────────────────────────────────────────────────
	totalRow := len(orders) + 3
	totalRowStr := strconv.Itoa(totalRow)
	f.MergeCell(sheet, "A"+totalRowStr, "C"+totalRowStr)
	f.SetCellValue(sheet, "A"+totalRowStr, fmt.Sprintf("TOTAL  (%d órdenes)", len(orders)))
	f.SetCellStyle(sheet, "A"+totalRowStr, "C"+totalRowStr, totalLabelStyle)
	f.SetCellValue(sheet, "D"+totalRowStr, totalRevenue)
	f.SetCellStyle(sheet, "D"+totalRowStr, "D"+totalRowStr, totalStyle)
	f.SetCellStyle(sheet, "E"+totalRowStr, "H"+totalRowStr, totalLabelStyle)
	f.SetRowHeight(sheet, totalRow, 28)

	// ── Ancho de columnas ──────────────────────────────────────────────────────
	colWidths := map[string]float64{"A": 8, "B": 28, "C": 12, "D": 18, "E": 18, "F": 18, "G": 18, "H": 22}
	for col, w := range colWidths {
		f.SetColWidth(sheet, col, col, w)
	}

	// ── Freeze pane (fijar fila de encabezado) ─────────────────────────────────
	f.SetPanes(sheet, &excelize.Panes{
		Freeze:      true,
		Split:       false,
		XSplit:      0,
		YSplit:      2,
		TopLeftCell: "A3",
		ActivePane:  "bottomLeft",
	})

	// ── Filtro automático ──────────────────────────────────────────────────────
	f.AutoFilter(sheet, "A2:H2", nil)

	var buf bytes.Buffer
	if err := f.Write(&buf); err != nil {
		response.InternalError(w, "Failed to generate Excel")
		return
	}

	filename := fmt.Sprintf("ordenes_chakana_%s.xlsx", time.Now().Format("2006-01-02"))
	w.Header().Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	w.Header().Set("Content-Length", strconv.Itoa(buf.Len()))
	w.Write(buf.Bytes())
}

func (h *OrderHandler) ExportOrdersPDF(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	orders, err := h.service.GetAllOrders(ctx)
	if err != nil {
		response.InternalError(w, "Failed to export orders")
		return
	}

	pdfBytes, err := h.service.GenerateOrdersPDF(orders)
	if err != nil {
		response.InternalError(w, "Failed to generate PDF")
		return
	}

	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=orders_%s.pdf", time.Now().Format("2006-01-02")))
	w.Write(pdfBytes)
}

// Coupon handlers
func (h *OrderHandler) ValidateCoupon(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	userID, err := strconv.Atoi(r.Header.Get("X-User-ID"))
	if err != nil || userID == 0 {
		response.Unauthorized(w, "Invalid or missing user ID")
		return
	}

	var req struct {
		Code       string  `json:"code"`
		Subtotal   float64 `json:"subtotal"`
		ProductIDs []int   `json:"product_ids,omitempty"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.Code == "" || req.Subtotal <= 0 {
		response.BadRequest(w, "Code and subtotal are required")
		return
	}

	coupon, discount, err := h.service.ValidateCoupon(ctx, req.Code, userID, req.Subtotal, req.ProductIDs)
	if err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	result := map[string]interface{}{
		"valid":           true,
		"coupon":          coupon,
		"discount_amount": discount,
		"final_amount":    req.Subtotal - discount,
	}

	response.Success(w, result)
}

func (h *OrderHandler) GetActiveCoupons(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	coupons, err := h.service.GetActiveCoupons(ctx)
	if err != nil {
		response.InternalError(w, "Failed to get coupons")
		return
	}

	response.Success(w, coupons)
}

func (h *OrderHandler) GetAllCoupons(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	coupons, err := h.service.GetAllCoupons(ctx)
	if err != nil {
		response.InternalError(w, "Failed to get coupons")
		return
	}

	response.Success(w, coupons)
}

func (h *OrderHandler) CreateCoupon(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req struct {
		Code              string   `json:"code"`
		DiscountType      string   `json:"discount_type"`
		DiscountValue     float64  `json:"discount_value"`
		TargetMaterial    *string  `json:"target_material,omitempty"`
		MinPurchaseAmount float64  `json:"min_purchase_amount"`
		MaxDiscountAmount *float64 `json:"max_discount_amount,omitempty"`
		UsageLimit        *int     `json:"usage_limit,omitempty"`
		IsActive          *bool    `json:"is_active,omitempty"`
		ValidFrom         *string  `json:"valid_from,omitempty"`
		ValidUntil        *string  `json:"valid_until,omitempty"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if req.Code == "" {
		response.BadRequest(w, "Coupon code is required")
		return
	}
	if req.DiscountType != "PERCENTAGE" && req.DiscountType != "FIXED" {
		response.BadRequest(w, "discount_type must be PERCENTAGE or FIXED")
		return
	}
	if req.DiscountValue <= 0 {
		response.BadRequest(w, "discount_value must be greater than 0")
		return
	}
	if req.DiscountType == "PERCENTAGE" && req.DiscountValue > 100 {
		response.BadRequest(w, "percentage discount cannot be greater than 100")
		return
	}

	now := time.Now()
	validFrom := now
	if req.ValidFrom != nil && *req.ValidFrom != "" {
		parsed, err := time.Parse(time.RFC3339, *req.ValidFrom)
		if err != nil {
			response.BadRequest(w, "valid_from must be RFC3339")
			return
		}
		validFrom = parsed
	}

	var validUntil *time.Time
	if req.ValidUntil != nil && *req.ValidUntil != "" {
		parsed, err := time.Parse(time.RFC3339, *req.ValidUntil)
		if err != nil {
			response.BadRequest(w, "valid_until must be RFC3339")
			return
		}
		validUntil = &parsed
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	// New coupons are private by default; admin must explicitly publish them
	modelCoupon := &models.Coupon{
		Code:              req.Code,
		DiscountType:      req.DiscountType,
		DiscountValue:     req.DiscountValue,
		TargetMaterial:    req.TargetMaterial,
		MinPurchaseAmount: req.MinPurchaseAmount,
		MaxDiscountAmount: req.MaxDiscountAmount,
		UsageLimit:        req.UsageLimit,
		IsActive:          isActive,
		IsPublic:          false,
		ValidFrom:         validFrom,
		ValidUntil:        validUntil,
	}

	if err := h.service.CreateCoupon(ctx, modelCoupon); err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	response.Success(w, modelCoupon)
}

func (h *OrderHandler) DeleteCoupon(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil || id <= 0 {
		response.BadRequest(w, "Invalid coupon ID")
		return
	}

	if err := h.service.DeleteCouponByID(ctx, id); err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	response.Success(w, map[string]string{"message": "Coupon deleted successfully"})
}

func (h *OrderHandler) DeleteAllCoupons(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	deleted, err := h.service.DeleteAllCoupons(ctx)
	if err != nil {
		response.InternalError(w, "Failed to clear coupons")
		return
	}

	response.Success(w, map[string]interface{}{
		"message":       "Coupons cleared successfully",
		"deleted_count": deleted,
	})
}

func (h *OrderHandler) PublishCoupon(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil || id <= 0 {
		response.BadRequest(w, "Invalid coupon ID")
		return
	}

	var req struct {
		IsPublic bool `json:"is_public"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	if err := h.service.SetCouponPublic(ctx, id, req.IsPublic); err != nil {
		response.BadRequest(w, err.Error())
		return
	}

	msg := "Coupon published successfully"
	if !req.IsPublic {
		msg = "Coupon unpublished successfully"
	}
	response.Success(w, map[string]string{"message": msg})
}
