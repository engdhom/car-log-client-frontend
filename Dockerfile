# Build context is frontend/ (see docker-compose.yml): the client depends on ../package (file: link).
FROM node:22-alpine AS build
WORKDIR /app/package
COPY package/package*.json ./
RUN npm ci
COPY package/ ./
RUN npm run build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM nginx:alpine
# nginx renders templates/*.template with environment variables at start (API_UPSTREAM).
COPY client/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
