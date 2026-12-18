# VIVA+ Saúde (front) — imagem de produção.
# Build: docker build -t viva-saude-front .
# O nginx serve o build estático e repassa /api para a API (mesma origem: sem CORS e o
# cookie de refresh SameSite=Strict funciona). Endereço da API: variável API_UPSTREAM.

# ---- 1) Build com Node ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .

# Variáveis do Vite entram no bundle na hora do build (não são segredos).
# Vazio = a API fica na mesma origem, atrás do nginx (recomendado).
ARG VITE_API_URL=
# Em produção, os atalhos das contas de demonstração ficam escondidos.
ARG VITE_SHOW_DEMO_ACCOUNTS=false
ENV VITE_API_URL=$VITE_API_URL \
    VITE_SHOW_DEMO_ACCOUNTS=$VITE_SHOW_DEMO_ACCOUNTS

RUN npm run build

# ---- 2) nginx sem privilégios ----
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Endereço da API vista de dentro do container (no compose, o serviço "api").
ENV API_UPSTREAM=http://api:8080 \
    CSP_CONNECT_SRC="'self'"

COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
