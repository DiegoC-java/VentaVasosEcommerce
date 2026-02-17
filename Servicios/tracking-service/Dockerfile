FROM golang:1.21-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git
COPY shared/go.mod shared/go.sum ./shared/
COPY tracking-service/go.mod tracking-service/go.sum ./tracking-service/
RUN cd shared && go mod download
RUN cd tracking-service && go mod download
COPY shared/ ./shared/
COPY tracking-service/ ./tracking-service/
WORKDIR /app/tracking-service
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o /tracking-service ./cmd/server

FROM alpine:latest
RUN apk --no-cache add ca-certificates curl tzdata
WORKDIR /root/
COPY --from=builder /tracking-service .
EXPOSE 8083
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8083/health || exit 1
CMD ["./tracking-service"]
