# Build Stage
FROM node:20-alpine AS build

WORKDIR /app

# Copy dependency files
COPY frontend/package*.json ./frontend/
COPY shared ./shared

# Install dependencies in the frontend folder
WORKDIR /app/frontend
RUN npm install

# Copy source files
WORKDIR /app
COPY frontend ./frontend

# Run build
WORKDIR /app/frontend
RUN npm run build

# Production Stage
FROM nginx:alpine

COPY --from=build /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
