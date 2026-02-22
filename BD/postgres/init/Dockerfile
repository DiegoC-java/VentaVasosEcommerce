# Imagen base con Node.js para ejecutar Prisma
FROM node:20-alpine

# Instalar herramientas de PostgreSQL client, openssl y pnpm
RUN apk add --no-cache postgresql-client openssl && \
    corepack enable && \
    corepack prepare pnpm@latest --activate

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de Prisma
COPY package.json pnpm-lock.yaml* tsconfig.json ./
COPY schema.prisma ./
COPY seed.ts ./

# Instalar dependencias
RUN pnpm install --frozen-lockfile

# Script de inicialización
COPY init-db.sh /init-db.sh
RUN chmod +x /init-db.sh

CMD ["/init-db.sh"]
