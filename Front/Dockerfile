# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar package files
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar código fuente
COPY . .

# Generar Prisma Client
RUN npx prisma generate

# Build de Next.js
RUN npm run build

# Runtime stage
FROM node:20-alpine

WORKDIR /app

# Instalar libssl, dumb-init y postgresql-client
RUN apk add --no-cache openssl dumb-init postgresql-client ca-certificates

# Copiar package files
COPY package*.json ./

# Instalar dependencias completas para poder ejecutar prisma
RUN npm install

# Copiar prisma schema y archivos necesarios PRIMERO
COPY prisma ./prisma

# Generar Prisma Client en runtime
RUN npx prisma generate

# Copiar build desde stage anterior
COPY --from=builder /app/.next ./.next

# Copiar node_modules/@prisma (incluyendo client y engine)
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copiar el script de entrypoint
COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

# Crear carpeta public
RUN mkdir -p ./public

# Exponer puerto
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Usar dumb-init para manejar signals correctamente
ENTRYPOINT ["dumb-init", "--"]

# Comando para correr
CMD ["sh", "/app/entrypoint.sh"]
