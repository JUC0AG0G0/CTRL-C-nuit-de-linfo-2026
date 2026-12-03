# Image de PROD du backend (le dev utilise node:22-alpine directement, voir docker-compose.yml)
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --from=build /app/dist ./dist
EXPOSE 3000
# L'image node fournit l'utilisateur non privilégié « node »
USER node
CMD ["node", "dist/main"]
