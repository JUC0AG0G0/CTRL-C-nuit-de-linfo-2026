# Image de PROD du frontend : build Vite puis service par nginx (+ proxy /api vers le backend)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
ARG BUILD_DATE
ENV BUILD_DATE=$BUILD_DATE
RUN npm run build

# Variante officielle de nginx qui tourne sans root (écoute sur 8080)
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
