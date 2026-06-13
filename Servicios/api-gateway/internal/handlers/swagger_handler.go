package handlers

import (
	_ "embed"
	"net/http"
)

//go:embed static/swagger-ui.css
var swaggerCSS []byte

//go:embed static/swagger-ui-bundle.js
var swaggerJS []byte

func SwaggerStaticCSS(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/css; charset=utf-8")
	w.Header().Set("Cache-Control", "max-age=86400")
	w.Write(swaggerCSS) //nolint:errcheck
}

func SwaggerStaticJS(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	w.Header().Set("Cache-Control", "max-age=86400")
	w.Write(swaggerJS) //nolint:errcheck
}

const swaggerHTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>ChaKana Glass — API Docs</title>
  <link rel="stylesheet" href="/docs/static/swagger-ui.css"/>
  <style>
    :root { --chakana-dark: #1A1A2E; --chakana-gold: #E2B04A; }
    body { margin: 0; background: #f8f8f8; }
    .swagger-ui .topbar { background: var(--chakana-dark); padding: 12px 24px; }
    .swagger-ui .topbar a { display: flex; align-items: center; gap: 12px; text-decoration: none; }
    .topbar-brand { color: var(--chakana-gold); font-size: 20px; font-weight: bold; font-family: sans-serif; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: var(--chakana-dark); }
    .swagger-ui .opblock.opblock-post .opblock-summary { border-color: var(--chakana-gold); }
  </style>
</head>
<body>
<div id="swagger-ui"></div>
<script src="/docs/static/swagger-ui-bundle.js"></script>
<script>
window.onload = () => {
  SwaggerUIBundle({
    url: "/docs/openapi.json",
    dom_id: '#swagger-ui',
    presets: [SwaggerUIBundle.presets.apis],
    layout: "BaseLayout",
    deepLinking: true,
    showExtensions: true,
    showCommonExtensions: true,
    persistAuthorization: true,
  });
};
</script>
</body>
</html>`

const openAPISpec = `{
  "openapi": "3.0.3",
  "info": {
    "title": "ChaKana Glass — API",
    "version": "1.0.0",
    "description": "API Gateway para la tienda online ChaKana Glass. MercadoPago en modo sandbox.",
    "contact": { "email": "diegocontreraskwk14@gmail.com" }
  },
  "servers": [
    { "url": "http://localhost:8080/api/v1", "description": "Desarrollo local" }
  ],
  "components": {
    "securitySchemes": {
      "BearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT",
        "description": "Token JWT obtenido en /auth/login o /auth/register"
      }
    },
    "schemas": {
      "Error": {
        "type": "object",
        "properties": {
          "error": { "type": "string" },
          "message": { "type": "string" }
        }
      },
      "LoginRequest": {
        "type": "object",
        "required": ["email", "password"],
        "properties": {
          "email": { "type": "string", "format": "email", "example": "admin@chakanaglass.cl" },
          "password": { "type": "string", "example": "password123" }
        }
      },
      "RegisterRequest": {
        "type": "object",
        "required": ["email", "password", "firstName"],
        "properties": {
          "email": { "type": "string", "format": "email" },
          "password": { "type": "string", "minLength": 8 },
          "firstName": { "type": "string" },
          "lastName": { "type": "string" }
        }
      },
      "AuthResponse": {
        "type": "object",
        "properties": {
          "token": { "type": "string" },
          "user": {
            "type": "object",
            "properties": {
              "id": { "type": "integer" },
              "email": { "type": "string" },
              "firstName": { "type": "string" },
              "lastName": { "type": "string" },
              "role": { "type": "string", "enum": ["CUSTOMER", "ADMIN", "DRIVER"] }
            }
          }
        }
      },
      "Product": {
        "type": "object",
        "properties": {
          "id": { "type": "integer" },
          "sku": { "type": "string" },
          "name": { "type": "string" },
          "description": { "type": "string" },
          "base_price_clp": { "type": "number" },
          "stock": { "type": "integer" },
          "material": { "type": "string" },
          "color": { "type": "string" },
          "images": { "type": "array", "items": { "type": "string" } },
          "rating": { "type": "number" },
          "reviews": { "type": "integer" }
        }
      },
      "Order": {
        "type": "object",
        "properties": {
          "id": { "type": "integer" },
          "user_id": { "type": "integer" },
          "status": { "type": "string", "enum": ["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"] },
          "payment_status": { "type": "string", "enum": ["PENDING","APPROVED","REJECTED","REFUNDED"] },
          "total_amount": { "type": "number" },
          "items": { "type": "array" }
        }
      }
    }
  },
  "tags": [
    { "name": "Auth", "description": "Autenticación y gestión de usuarios" },
    { "name": "Products", "description": "Catálogo de productos" },
    { "name": "Cart", "description": "Carrito de compras" },
    { "name": "Orders", "description": "Órdenes de compra" },
    { "name": "Payments", "description": "Pagos con MercadoPago (sandbox)" },
    { "name": "Admin", "description": "Panel de administración (requiere rol ADMIN)" },
    { "name": "Coupons", "description": "Cupones de descuento" }
  ],
  "paths": {
    "/auth/login": {
      "post": {
        "tags": ["Auth"],
        "summary": "Iniciar sesión",
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "$ref": "#/components/schemas/LoginRequest" } } } },
        "responses": {
          "200": { "description": "Login exitoso", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/AuthResponse" } } } },
          "401": { "description": "Credenciales inválidas" }
        }
      }
    },
    "/auth/register": {
      "post": {
        "tags": ["Auth"],
        "summary": "Registrar usuario",
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "$ref": "#/components/schemas/RegisterRequest" } } } },
        "responses": {
          "201": { "description": "Usuario creado", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/AuthResponse" } } } },
          "409": { "description": "Email ya existe" }
        }
      }
    },
    "/auth/forgot-password": {
      "post": {
        "tags": ["Auth"],
        "summary": "Solicitar recuperación de contraseña",
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["email"], "properties": { "email": { "type": "string", "format": "email" } } } } } },
        "responses": { "200": { "description": "Email enviado si el usuario existe" } }
      }
    },
    "/auth/reset-password": {
      "post": {
        "tags": ["Auth"],
        "summary": "Restablecer contraseña con token",
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["token","password"], "properties": { "token": { "type": "string" }, "password": { "type": "string", "minLength": 8 } } } } } },
        "responses": {
          "200": { "description": "Contraseña actualizada" },
          "400": { "description": "Token inválido o expirado" }
        }
      }
    },
    "/auth/verify-email": {
      "get": {
        "tags": ["Auth"],
        "summary": "Verificar email con token",
        "parameters": [{ "in": "query", "name": "token", "required": true, "schema": { "type": "string" } }],
        "responses": {
          "200": { "description": "Email verificado" },
          "400": { "description": "Token inválido o expirado" }
        }
      }
    },
    "/auth/me": {
      "get": {
        "tags": ["Auth"],
        "summary": "Obtener perfil del usuario autenticado",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Perfil del usuario" }, "401": { "description": "No autenticado" } }
      }
    },
    "/auth/profile": {
      "put": {
        "tags": ["Auth"],
        "summary": "Actualizar perfil",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "first_name": { "type": "string" }, "last_name": { "type": "string" }, "phone": { "type": "string" }, "address": { "type": "string" }, "city": { "type": "string" }, "region": { "type": "string" } } } } } },
        "responses": { "200": { "description": "Perfil actualizado" } }
      }
    },
    "/products": {
      "get": {
        "tags": ["Products"],
        "summary": "Listar productos",
        "parameters": [
          { "in": "query", "name": "page", "schema": { "type": "integer", "default": 1 } },
          { "in": "query", "name": "limit", "schema": { "type": "integer", "default": 20 } },
          { "in": "query", "name": "search", "schema": { "type": "string" } },
          { "in": "query", "name": "material", "schema": { "type": "string" } },
          { "in": "query", "name": "min_price", "schema": { "type": "number" } },
          { "in": "query", "name": "max_price", "schema": { "type": "number" } },
          { "in": "query", "name": "in_stock", "schema": { "type": "boolean" } },
          { "in": "query", "name": "sort", "schema": { "type": "string", "enum": ["price_asc","price_desc","rating","newest"] } }
        ],
        "responses": { "200": { "description": "Lista de productos" } }
      },
      "post": {
        "tags": ["Products"],
        "summary": "Crear producto (Admin)",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Product" } } } },
        "responses": { "201": { "description": "Producto creado" } }
      }
    },
    "/products/{id}": {
      "get": {
        "tags": ["Products"],
        "summary": "Obtener producto por ID",
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "responses": { "200": { "description": "Producto" }, "404": { "description": "No encontrado" } }
      },
      "put": {
        "tags": ["Products"],
        "summary": "Actualizar producto (Admin)",
        "security": [{ "BearerAuth": [] }],
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Product" } } } },
        "responses": { "200": { "description": "Producto actualizado" } }
      },
      "delete": {
        "tags": ["Products"],
        "summary": "Eliminar producto (Admin)",
        "security": [{ "BearerAuth": [] }],
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "responses": { "200": { "description": "Eliminado" } }
      }
    },
    "/products/{id}/stock": {
      "patch": {
        "tags": ["Products"],
        "summary": "Actualizar stock",
        "security": [{ "BearerAuth": [] }],
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "quantity": { "type": "integer" } } } } } },
        "responses": { "200": { "description": "Stock actualizado" } }
      }
    },
    "/products/{id}/reviews": {
      "get": {
        "tags": ["Products"],
        "summary": "Listar reseñas del producto",
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "responses": { "200": { "description": "Reseñas" } }
      },
      "post": {
        "tags": ["Products"],
        "summary": "Crear/actualizar reseña",
        "security": [{ "BearerAuth": [] }],
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["rating"], "properties": { "rating": { "type": "integer", "minimum": 1, "maximum": 5 }, "comment": { "type": "string" } } } } } },
        "responses": { "200": { "description": "Reseña guardada" } }
      }
    },
    "/cart": {
      "get": {
        "tags": ["Cart"],
        "summary": "Obtener carrito",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Carrito del usuario" } }
      },
      "delete": {
        "tags": ["Cart"],
        "summary": "Vaciar carrito",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Carrito vaciado" } }
      }
    },
    "/cart/items": {
      "post": {
        "tags": ["Cart"],
        "summary": "Agregar item al carrito",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["product_id","quantity"], "properties": { "product_id": { "type": "integer" }, "quantity": { "type": "integer" } } } } } },
        "responses": { "200": { "description": "Item agregado" } }
      }
    },
    "/orders": {
      "get": {
        "tags": ["Orders"],
        "summary": "Listar mis órdenes",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Órdenes del usuario" } }
      },
      "post": {
        "tags": ["Orders"],
        "summary": "Crear orden",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "coupon_code": { "type": "string" }, "shipping_address": { "type": "string" }, "region": { "type": "string" } } } } } },
        "responses": { "201": { "description": "Orden creada", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Order" } } } } }
      }
    },
    "/orders/{id}": {
      "get": {
        "tags": ["Orders"],
        "summary": "Obtener orden por ID",
        "security": [{ "BearerAuth": [] }],
        "parameters": [{ "in": "path", "name": "id", "required": true, "schema": { "type": "integer" } }],
        "responses": { "200": { "description": "Orden" } }
      }
    },
    "/payments/create": {
      "post": {
        "tags": ["Payments"],
        "summary": "Crear preferencia de pago MercadoPago (sandbox)",
        "description": "Crea una preferencia de pago en MercadoPago. En modo sandbox, usar tarjetas de prueba de MP.",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["order_id"], "properties": { "order_id": { "type": "integer" } } } } } },
        "responses": {
          "200": { "description": "Preferencia creada con init_point y preference_id" },
          "400": { "description": "Error en la solicitud" }
        }
      }
    },
    "/payments/public-key": {
      "get": {
        "tags": ["Payments"],
        "summary": "Obtener public key de MercadoPago",
        "responses": { "200": { "description": "Public key para el SDK frontend" } }
      }
    },
    "/webhooks/mercadopago": {
      "post": {
        "tags": ["Payments"],
        "summary": "Webhook de notificaciones MercadoPago",
        "description": "Recibe notificaciones de pago de MercadoPago (IPN/webhooks). Validar firma HMAC.",
        "responses": { "200": { "description": "OK" } }
      }
    },
    "/coupons": {
      "get": {
        "tags": ["Coupons"],
        "summary": "Listar cupones activos",
        "responses": { "200": { "description": "Cupones disponibles" } }
      }
    },
    "/coupons/validate": {
      "post": {
        "tags": ["Coupons"],
        "summary": "Validar cupón",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["code"], "properties": { "code": { "type": "string" } } } } } },
        "responses": { "200": { "description": "Cupón válido con descuento" }, "400": { "description": "Cupón inválido" } }
      }
    },
    "/admin/orders": {
      "get": {
        "tags": ["Admin"],
        "summary": "Listar todas las órdenes (Admin)",
        "security": [{ "BearerAuth": [] }],
        "parameters": [
          { "in": "query", "name": "status", "schema": { "type": "string" } },
          { "in": "query", "name": "page", "schema": { "type": "integer" } },
          { "in": "query", "name": "limit", "schema": { "type": "integer" } }
        ],
        "responses": { "200": { "description": "Todas las órdenes" } }
      }
    },
    "/admin/reports/sales": {
      "get": {
        "tags": ["Admin"],
        "summary": "Reporte de ventas",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Estadísticas de ventas" } }
      }
    },
    "/admin/reports/orders/csv": {
      "get": {
        "tags": ["Admin"],
        "summary": "Exportar órdenes como Excel (.xlsx)",
        "description": "Descarga un archivo Excel profesional con colores ChaKana Glass",
        "security": [{ "BearerAuth": [] }],
        "responses": {
          "200": {
            "description": "Archivo Excel",
            "content": { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {} }
          }
        }
      }
    },
    "/admin/users": {
      "get": {
        "tags": ["Admin"],
        "summary": "Listar usuarios",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Lista de usuarios" } }
      }
    },
    "/admin/coupons": {
      "get": {
        "tags": ["Admin"],
        "summary": "Listar todos los cupones",
        "security": [{ "BearerAuth": [] }],
        "responses": { "200": { "description": "Cupones" } }
      },
      "post": {
        "tags": ["Admin"],
        "summary": "Crear cupón",
        "security": [{ "BearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "required": ["code","discount_type","discount_value"], "properties": { "code": { "type": "string" }, "discount_type": { "type": "string", "enum": ["PERCENTAGE","FIXED"] }, "discount_value": { "type": "number" }, "min_order_amount": { "type": "number" }, "usage_limit": { "type": "integer" }, "expires_at": { "type": "string", "format": "date-time" } } } } } },
        "responses": { "201": { "description": "Cupón creado" } }
      }
    }
  }
}`

func SwaggerUI(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	w.Write([]byte(swaggerHTML)) //nolint:errcheck
}

func SwaggerSpec(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.WriteHeader(http.StatusOK)
	w.Write([]byte(openAPISpec)) //nolint:errcheck
}
