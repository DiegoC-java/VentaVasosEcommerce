# Multi-stage build for Catalog Service

# Stage 1: Builder
FROM golang:1.21-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache git

# Copy go mod files
COPY shared/go.mod shared/go.sum ./shared/
COPY catalog-service/go.mod catalog-service/go.sum ./catalog-service/

# Download dependencies
RUN cd shared && go mod download
RUN cd catalog-service && go mod download

# Copy source code
COPY shared/ ./shared/
COPY catalog-service/ ./catalog-service/

# Build the application
WORKDIR /app/catalog-service
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o /catalog-service ./cmd/server

# Stage 2: Runtime
FROM alpine:latest

# Install ca-certificates for HTTPS && curl for healthcheck
RUN apk --no-cache add ca-certificates curl tzdata

WORKDIR /root/

# Copy binary from builder
COPY --from=builder /catalog-service .

# Expose port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8081/health || exit 1

# Run the binary
CMD ["./catalog-service"]
