# syntax=docker/dockerfile:1
# check=skip=SecretsUsedInArgOrEnv
# (The only build args are the Supabase URL and anon/publishable key, which are
# public by design: Vite inlines them into the browser bundle. Not secrets.)

# -----------------------------------------------------------------------------
# Gestion du troupeau — one image: Express API (/api/*) + built React SPA.
# Used by Render (runtime: docker) and, later, Azure App Service / Container Apps.
#
# Build:
#   docker build -t saasagriapp \
#     --build-arg VITE_SUPABASE_URL=https://xxxx.supabase.co \
#     --build-arg VITE_SUPABASE_ANON_KEY=xxxx .
# -----------------------------------------------------------------------------

ARG NODE_VERSION=22

# ---- Stage 1: build the React client (Vite) ---------------------------------
FROM node:${NODE_VERSION}-alpine AS client-build
WORKDIR /app/client

# Vite inlines VITE_* variables at build time. Build args are visible as
# environment variables to the RUN steps below (Render passes service env vars
# with matching names as build args). Optional VITE_API_URL for a remote API.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_API_URL

# Manifests first for layer caching; the lock file is optional (npm ci if present).
COPY client/package.json client/package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY client/ ./
RUN npm run build

# ---- Stage 2: server production dependencies --------------------------------
FROM node:${NODE_VERSION}-alpine AS server-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

# ---- Stage 3: runtime --------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS runtime
LABEL org.opencontainers.image.title="saasagriapp" \
      org.opencontainers.image.description="Gestion du troupeau - Express API + React SPA"

ENV NODE_ENV=production \
    PORT=10000

WORKDIR /app/server

# Layout mirrors the repo so server/src/index.js finds ../../client/dist by default.
# The official image ships a non-root "node" user (uid/gid 1000).
COPY --link --chown=1000:1000 --from=server-deps /app/server/node_modules ./node_modules
COPY --link --chown=1000:1000 server/package.json ./package.json
COPY --link --chown=1000:1000 server/src ./src
COPY --link --chown=1000:1000 --from=client-build /app/client/dist /app/client/dist

USER node

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||10000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]
