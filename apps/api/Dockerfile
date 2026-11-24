FROM node:22-alpine AS base
# Test-only binaries (Cypress) are never needed inside images
ENV CYPRESS_INSTALL_BINARY=0
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app

# Manifests first – the dependency layer is cached until a lockfile / package.json changes
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/client/package.json ./apps/client/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY . .

ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
RUN pnpm --filter api exec prisma generate
RUN pnpm --filter api run build
RUN pnpm --filter api deploy --prod /prod/api

# pnpm deploy omits @prisma/client-runtime-utils (transitive dep of generated client) — copy from builder
RUN PRISMA_UTILS="$(ls -d /app/node_modules/.pnpm/@prisma+client-runtime-utils@* 2>/dev/null | head -1)" && \
    mkdir -p /prod/api/node_modules/@prisma && \
    cp -r "$PRISMA_UTILS/node_modules/@prisma/client-runtime-utils" /prod/api/node_modules/@prisma/

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    API_PORT=4000 \
    DB_SSL_CA_PATH=/etc/ssl/certs/rds-global-bundle.pem

# The base image ships npm/corepack with vulnerable bundled deps (Trivy). npm stays for
# `npx prisma migrate deploy` inside the container, upgraded; corepack is not needed at runtime.
RUN npm install -g npm@11.21.2 && npm cache clean --force && \
    rm -rf /usr/local/lib/node_modules/corepack /usr/local/bin/corepack

# Amazon RDS CA bundle – lets the API verify the database TLS certificate (no MITM)
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /etc/ssl/certs/rds-global-bundle.pem

# Run as an unprivileged user (the official image ships a `node` user, uid 1000)
COPY --from=builder --chown=node:node /prod/api/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/apps/api/dist ./dist
COPY --from=builder --chown=node:node /app/apps/api/prisma ./prisma
# Prisma 7: migrate deploy reads datasource.url from prisma.config.ts (not in schema.prisma)
COPY --from=builder --chown=node:node /app/apps/api/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=node:node /prod/api/package.json ./
USER node

EXPOSE 4000
# Liveness only – the readiness endpoint (/health/ready) is for the load balancer / orchestrator
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.API_PORT||4000)+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/src/main.js"]
