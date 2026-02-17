FROM golang:1.21-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git
COPY shared/go.mod shared/go.sum ./shared/
COPY notification-service/go.mod notification-service/go.sum ./notification-service/
RUN cd shared && go mod download
RUN cd notification-service && go mod download
COPY shared/ ./shared/
COPY notification-service/ ./notification-service/
WORKDIR /app/notification-service
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o /notification-service ./cmd/server

FROM alpine:latest
RUN apk --no-cache add ca-certificates curl tzdata
WORKDIR /root/
COPY --from=builder /notification-service .
EXPOSE 8084
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8084/health || exit 1
CMD ["./notification-service"]
