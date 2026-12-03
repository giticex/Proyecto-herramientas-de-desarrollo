# Etapa 1: compila el bundle estático con Vite.
# VITE_API_URL es la URL que usa el NAVEGADOR. Con nginx haciendo de proxy,
# basta con el origen del propio frontend (http://localhost:5173), sin CORS.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:5173
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Etapa 2: sirve los estáticos con nginx y hace proxy /api hacia el backend.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
    CMD wget -q --spider http://127.0.0.1/healthz || exit 1
