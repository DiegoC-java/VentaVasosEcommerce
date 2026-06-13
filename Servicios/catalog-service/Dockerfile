# Multi-stage build for Catalog Service

# Stage 1: Builder
FROM golang:1.24-alpine AS builder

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
FROM alpine:3.21

RUN apk --no-cache add ca-certificates tzdata

WORKDIR /root/

COPY --from=builder /catalog-service .

EXPOSE 8081

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:8081/health || exit 1

CMD ["./catalog-service"]
