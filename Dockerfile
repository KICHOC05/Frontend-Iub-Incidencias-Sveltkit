FROM node:24-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY . .

# URL que utilizará el navegador, no el nombre interno de otro contenedor.
ARG PUBLIC_API_BASE_URL=http://127.0.0.1:8000
ENV PUBLIC_API_BASE_URL=${PUBLIC_API_BASE_URL}
ARG PUBLIC_AUX_API_BASE_URL=
ENV PUBLIC_AUX_API_BASE_URL=${PUBLIC_AUX_API_BASE_URL}
ARG PUBLIC_PORTAL_URL=
ENV PUBLIC_PORTAL_URL=${PUBLIC_PORTAL_URL}

RUN npm run build \
    && npm prune --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5173

WORKDIR /app

COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json

USER node

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/', {signal: AbortSignal.timeout(3000)}).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "build"]
