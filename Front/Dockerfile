FROM node:20-alpine

WORKDIR /app

# Instalar dumb-init y netcat para health checks
RUN apk add --no-cache dumb-init ca-certificates netcat-openbsd

# Copiar package files del Frontend
COPY Front/package.json Front/package-lock.json* ./

# Instalar todas las dependencias
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

# Copiar todo el código del Frontend
COPY Front/ .

# Build de Next.js
RUN npm run build

# Copiar el script de entrypoint
COPY Front/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

# Exponer puerto
EXPOSE 3000

# Health check - el proceso debe finalizar para que Docker lo considere exitoso
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD node -e "const req=require('http').get('http://localhost:3000',(r)=>{r.resume(); if(r.statusCode===200){process.exit(0)} process.exit(1)}); req.on('error',()=>process.exit(1)); req.setTimeout(8000,()=>{req.destroy(); process.exit(1)});"

# Usar dumb-init para manejar signals correctamente
ENTRYPOINT ["dumb-init", "--"]

# Comando para correr
CMD ["sh", "/app/entrypoint.sh"]
