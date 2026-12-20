# syntax=docker/dockerfile:1
# Build context: the monorepo root (needs packages/shared). Example:
#   docker build -f apps/api/Dockerfile --build-arg APP_VERSION=$(git rev-parse --short HEAD) -t calories-diary-api .

ARG NODE_VERSION=24
ARG BUN_VERSION=1.4.5

# --- manifests: what bun install needs (every workspace is in bun.lock) --------
FROM oven/bun:${BUN_VERSION}-slim AS manifests
WORKDIR /repo
COPY bun.lock bunfig.toml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

# --- build: install api + shared from the lockfile, compile both --------------
FROM manifests AS build
RUN --mount=type=cache,id=bun-cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --ignore-scripts --filter "@calories-diary/api"
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN bun --filter @calories-diary/shared build \
 && bun --filter @calories-diary/api build

# --- prod: production dependencies only ---------------------------------------
FROM manifests AS prod
RUN --mount=type=cache,id=bun-cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --ignore-scripts --production --filter "@calories-diary/api"
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=build /repo/apps/api/dist apps/api/dist
RUN rm -rf apps/web

# --- runtime -------------------------------------------------------------------
FROM node:${NODE_VERSION}-slim AS runtime
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    PORT=3001 \
    APP_VERSION=${APP_VERSION}
# Same layout as the repo: bun's isolated node_modules link the packages by relative path.
COPY --from=prod --chown=node:node /repo /app
WORKDIR /app/apps/api
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/src/server.js"]
