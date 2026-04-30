# Build Stage
FROM node:20-alpine AS build

# Install build dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy dependency files
COPY backend/package*.json ./backend/
COPY shared ./shared
COPY data ./data

# Install dependencies in the backend folder
WORKDIR /app/backend
RUN npm install

# Copy source files
WORKDIR /app
COPY backend ./backend

# Run build
WORKDIR /app/backend
RUN npm run build

# Production Stage
FROM node:20-alpine AS production

# Runtime dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy root .env for production use
COPY .env /app/.env

COPY backend/package*.json ./backend/
COPY shared ./shared
COPY data ./data

WORKDIR /app/backend
RUN npm install --omit=dev

COPY --from=build /app/backend/dist ./dist

EXPOSE 3001
ENV PORT=3001
ENV NODE_ENV=production
ENV DOCKER_ENV=true

CMD ["node", "dist/backend/src/index.js"]
