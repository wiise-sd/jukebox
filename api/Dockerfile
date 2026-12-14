# Contexto de build: raiz do repositório (ver docker-compose.yml)
FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY web/package.json web/

FROM base AS build
RUN npm ci --workspace=api
COPY shared shared
COPY api api
RUN npm run build --workspace=api

FROM base
ENV NODE_ENV=production
RUN npm ci --omit=dev --workspace=api
COPY --from=build /app/api/dist api/dist
COPY api/drizzle api/drizzle
WORKDIR /app/api
USER node
EXPOSE 3000
CMD ["sh", "-c", "node dist/db/migrate.js && node dist/db/seed.js && exec node dist/server.js"]
