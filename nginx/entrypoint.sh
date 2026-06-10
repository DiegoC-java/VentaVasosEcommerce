#!/bin/sh
set -eu

CERT_DIR="/etc/letsencrypt/live/${SSL_DOMAIN}"
FULLCHAIN="${CERT_DIR}/fullchain.pem"
PRIVKEY="${CERT_DIR}/privkey.pem"

if [ ! -f "$FULLCHAIN" ] || [ ! -f "$PRIVKEY" ]; then
	mkdir -p "$CERT_DIR"
	openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
		-keyout "$PRIVKEY" \
		-out "$FULLCHAIN" \
		-subj "/CN=${SSL_DOMAIN}"
fi

envsubst '${SSL_DOMAIN}' < /etc/nginx/nginx.conf > /etc/nginx/nginx.generated.conf
exec nginx -c /etc/nginx/nginx.generated.conf -g 'daemon off;'
