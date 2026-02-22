FROM node:20-alpine

WORKDIR /app

# Instalar pnpm, dumb-init y netcat para health checks
RUN apk add --no-cache dumb-init ca-certificates netcat-openbsd && \
    corepack enable && \
    corepack prepare pnpm@latest --activate

# Copiar package files del Frontend
COPY Front/package.json Front/pnpm-lock.yaml* ./

# Instalar todas las dependencias
RUN pnpm install --frozen-lockfile

# Copiar todo el código del Frontend
COPY Front/ .

# Build de Next.js
RUN pnpm run build

# Copiar el script de entrypoint
COPY Front/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

# Exponer puerto
EXPOSE 3000

# Health check - dar más tiempo para la inicialización de DB
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Usar dumb-init para manejar signals correctamente
ENTRYPOINT ["dumb-init", "--"]

# Comando para correr
CMD ["sh", "/app/entrypoint.sh"]
