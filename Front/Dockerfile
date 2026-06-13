# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY Front/package.json Front/package-lock.json* ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

# Stage 2: Build the app
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY Front/ .
RUN mkdir -p /app/public
ENV NEXT_TELEMETRY_DISABLED=1
# NEXT_PUBLIC_* vars must be baked at build time — pass via docker-compose build.args
ARG NEXT_PUBLIC_API_URL=https://chakanaglass.cl/api/v1
ARG NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=""
ARG NEXT_PUBLIC_STORE_NAME="Chakana Glass"
ARG NEXT_PUBLIC_STORE_ADDRESS="Copiapó, Atacama"
ARG NEXT_PUBLIC_STORE_HOURS="Lunes a Viernes 9:00-18:00"
ARG NEXT_PUBLIC_STORE_PHONE="+56 9 XXXX XXXX"
ARG NEXT_PUBLIC_STORE_LAT="-27.3668"
ARG NEXT_PUBLIC_STORE_LNG="-70.3323"
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=$NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY
ENV NEXT_PUBLIC_STORE_NAME=$NEXT_PUBLIC_STORE_NAME
ENV NEXT_PUBLIC_STORE_ADDRESS=$NEXT_PUBLIC_STORE_ADDRESS
ENV NEXT_PUBLIC_STORE_HOURS=$NEXT_PUBLIC_STORE_HOURS
ENV NEXT_PUBLIC_STORE_PHONE=$NEXT_PUBLIC_STORE_PHONE
ENV NEXT_PUBLIC_STORE_LAT=$NEXT_PUBLIC_STORE_LAT
ENV NEXT_PUBLIC_STORE_LNG=$NEXT_PUBLIC_STORE_LNG
RUN npm run build

# Stage 3: Production runner (standalone output only)
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk add --no-cache dumb-init ca-certificates netcat-openbsd

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY Front/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD node -e "const req=require('http').get('http://localhost:3000',(r)=>{r.resume(); if(r.statusCode===200){process.exit(0)} process.exit(1)}); req.on('error',()=>process.exit(1)); req.setTimeout(8000,()=>{req.destroy(); process.exit(1)});"

ENTRYPOINT ["dumb-init", "--"]
CMD ["sh", "/app/entrypoint.sh"]
