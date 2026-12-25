# Build from the repo root:  docker build -f apps/api/Dockerfile .
FROM node:24-slim AS base
WORKDIR /app
RUN npm install -g npm@12.2.2 && apt-get update && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# ---- build: full install, shared package, Prisma client, TypeScript ----
FROM base AS build
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @bachelornest/shared --workspace @bachelornest/api --include-workspace-root
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
# prisma.config.ts reads DATABASE_URL; generating the client doesn't connect, so a placeholder is fine here.
ENV DATABASE_URL=mysql://build:build@localhost:3306/build
RUN npm run build -w @bachelornest/shared && npm run build -w @bachelornest/api
# This stage also runs migrations + seed (it has the Prisma CLI and tsx):
#   docker compose run --rm migrate

# ---- runtime: production deps only ----
FROM base AS runtime
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --workspace @bachelornest/shared --workspace @bachelornest/api --include-workspace-root \
  && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
WORKDIR /app/apps/api
ENV PORT=4000 UPLOAD_DIR=/data/uploads
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
