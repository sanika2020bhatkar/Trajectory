# ---------- Stage 1: build the React app ----------
FROM node:24-alpine AS build
WORKDIR /app

# 1. Install dependencies first, so this slow step is cached until package files change
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# 2. Copy the source and build. The API is on the same address, under /api (Nginx forwards it).
COPY . .
ENV VITE_API_BASE_URL=/api
RUN npm run build

# ---------- Stage 2: serve the built files with Nginx ----------
FROM nginx:1.30-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80