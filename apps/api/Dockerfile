FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app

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
ENV NODE_ENV=production

COPY --from=builder /prod/api/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/prisma ./prisma
# Prisma 7: migrate deploy reads datasource.url from prisma.config.ts (not in schema.prisma)
COPY --from=builder /app/apps/api/prisma.config.ts ./prisma.config.ts
COPY --from=builder /prod/api/package.json ./

EXPOSE 4000
CMD ["node", "dist/src/main.js"]
