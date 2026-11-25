FROM node:22-alpine AS base
# Test-only binaries (Cypress) are never needed inside images
ENV CYPRESS_INSTALL_BINARY=0
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/client/package.json ./apps/client/
COPY apps/api/package.json ./apps/api/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY . .

ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ARG AWS_COGNITO_REGION
ARG AWS_COGNITO_USER_POOL_ID
ARG AWS_COGNITO_CLIENT_ID
ARG AWS_COGNITO_DOMAIN

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    AWS_COGNITO_REGION=$AWS_COGNITO_REGION \
    AWS_COGNITO_USER_POOL_ID=$AWS_COGNITO_USER_POOL_ID \
    AWS_COGNITO_CLIENT_ID=$AWS_COGNITO_CLIENT_ID \
    AWS_COGNITO_DOMAIN=$AWS_COGNITO_DOMAIN

RUN pnpm --filter client run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# The standalone server only needs `node`: drop npm/corepack (and their vulnerable bundled deps)
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/client/.next/standalone ./
COPY --from=builder /app/apps/client/.next/static ./apps/client/.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "apps/client/server.js"]
