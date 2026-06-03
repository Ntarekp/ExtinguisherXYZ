# syntax=docker/dockerfile:1
# Single image shared by all five microservice containers and the
# migrate job. Each container differs only by the SERVICE/PORT env vars.
FROM node:20-alpine

# Tini for proper signal handling (clean container shutdown).
RUN apk add --no-cache tini
ENTRYPOINT ["/sbin/tini", "--"]

WORKDIR /app

# Install dependencies first (better layer caching). sequelize-cli is a
# runtime dependency here, so the migrate job can run with this image too.
COPY package*.json ./
RUN npm ci --omit=dev

# App source
COPY . .

# Default service mode; overridden per-container in docker-compose.yml
ENV SERVICE=all
ENV PORT=5000
EXPOSE 5000

CMD ["node", "server.js"]
