FROM golang:1.21-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git
COPY shared/go.mod shared/go.sum ./shared/
COPY api-gateway/go.mod api-gateway/go.sum ./api-gateway/
RUN cd shared && go mod download
RUN cd api-gateway && go mod download
COPY shared/ ./shared/
COPY api-gateway/ ./api-gateway/
WORKDIR /app/api-gateway
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o /api-gateway ./cmd/server

FROM alpine:latest
RUN apk --no-cache add ca-certificates curl tzdata
WORKDIR /root/
COPY --from=builder /api-gateway .
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1
CMD ["./api-gateway"]
