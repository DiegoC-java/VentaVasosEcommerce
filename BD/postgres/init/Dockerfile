# Imagen base con Node.js para ejecutar Prisma
FROM node:20-alpine

# Instalar herramientas de PostgreSQL client
RUN apk add --no-cache postgresql-client

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de Prisma
COPY package.json tsconfig.json ./
COPY schema.prisma ./
COPY seed.ts ./

# Instalar dependencias
RUN npm install

# Script de inicialización
COPY init-db.sh /init-db.sh
RUN chmod +x /init-db.sh

CMD ["/init-db.sh"]
