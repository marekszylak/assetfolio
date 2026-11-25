# Assetfolio API

NestJS 11 REST API behind the Assetfolio dashboard: portfolios and assets in PostgreSQL (Prisma 7), live prices from four external providers behind a Redis stale-while-revalidate cache, and authentication with AWS Cognito JWTs – or a local demo mode for development without AWS.

## Highlights

- **Authentication** – Cognito ID tokens verified with JWKS (RS256, issuer, audience, `token_use=id`); users are upserted on first request. Global guard, opt-out with `@Public()`.
- **Local auth mode** – `AUTH_MODE=local` replaces Cognito with a single demo user (`demo@assetfolio.local`) for local development; the API refuses to start that way when `NODE_ENV=production` ([`auth-mode.ts`](src/auth/auth-mode.ts)).
- **Ownership checks** on every portfolio / asset operation, symbol validation against provider catalogues, per-type asset limits.
- **Pricing layer** – strategy pattern over Finnhub, CoinGecko, ExchangeRate API and GoldAPI, Redis SWR cache, sliding-window rate limiter, graceful degradation without Redis.
- **Operational endpoints** – `/health/live` (liveness) and `/health/ready` (503 when PostgreSQL is unreachable; Redis never fails readiness because it is only a cache).
- **Hardening** – Helmet, strict CORS, `ValidationPipe` with whitelist + `forbidNonWhitelisted`, shutdown hooks, TLS to RDS verified against the AWS CA bundle ([`pool-config.ts`](src/prisma/pool-config.ts)).
- **Swagger** at `/api/docs`.

## Quick start

From the repository root (see the main [README](../../README.md) for the full flow):

```bash
docker compose up -d                  # PostgreSQL + Redis
pnpm --filter api db:setup            # migrate + generate client + demo seed
pnpm --filter api dev                 # http://localhost:4000 (watch mode)
```

## Environment variables

Read from the root `.env` (see [`.env.example`](../../.env.example)).

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_MODE` | `cognito` (default) or `local` (development only) |
| `AWS_COGNITO_REGION`, `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID` | Cognito pool – required when `AUTH_MODE=cognito` |
| `API_PORT` | Port, default `4000` |
| `CORS_ORIGIN` | Allowed browser origin, default `http://localhost:3000` |
| `REDIS_HOST`, `REDIS_PORT` | Redis, default `localhost:6379` |
| `FINNHUB_API_KEY` | Stocks (free key) |
| `COINGECKO_API_KEY` | Crypto (free demo key) |
| `GOLDAPI_KEY` | Metals (optional) |
| `DB_SSL_CA_PATH` | RDS CA bundle path (preset in the Docker image) |
| `DB_SSL_REJECT_UNAUTHORIZED` | Emergency switch only – `false` disables RDS certificate verification |

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start in watch mode |
| `pnpm build` / `pnpm start:prod` | Compile / run `dist` |
| `pnpm db:migrate` | `prisma migrate deploy` |
| `pnpm db:seed` | Idempotent demo data for the local demo user ([`prisma/seed.ts`](prisma/seed.ts)) |
| `pnpm db:setup` | Migrate, generate the Prisma client and seed |
| `pnpm test` / `pnpm test:cov` | Unit tests (Jest) / with coverage |
| `pnpm test:e2e` | HTTP-level tests of the real Nest app ([`test/`](test)) |
| `pnpm lint` | ESLint + Prettier |

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/`, `/health/live` | public | Liveness |
| GET | `/health/ready` | public | Readiness – checks the database |
| GET | `/auth/me` | ✔ | Current user |
| DELETE | `/auth/account` | ✔ | Delete account and all data |
| GET / POST | `/portfolios` | ✔ | List / create portfolios |
| GET / PATCH / DELETE | `/portfolios/:id` | ✔ | Read / rename / delete a portfolio |
| POST | `/portfolios/:id/assets` | ✔ | Add asset (validated symbol, per-type limit) |
| PATCH / DELETE | `/portfolios/:id/assets/:assetId` | ✔ | Update / delete asset |
| GET | `/pricing/symbols?type=STOCK&search=AA` | ✔ | Symbol search |
| POST | `/pricing/quotes` | ✔ | Batch quotes |
| GET | `/pricing/exchange-rate?from=USD&to=EUR` | ✔ | FX rate |
| GET | `/pricing/portfolio-value/:portfolioId` | ✔ | Portfolio value in USD |

Full schemas: Swagger UI at http://localhost:4000/api/docs.

## Structure

```
src/
├── app.setup.ts       # Helmet, CORS, validation, shutdown hooks (shared by main.ts and e2e tests)
├── app.controller.ts  # Liveness / readiness
├── auth/              # Cognito JWT strategy, global guard, local auth mode, decorators
├── portfolios/        # Portfolio CRUD + ownership checks
├── assets/            # Asset CRUD, symbol validation, per-type limits
├── pricing/           # Providers (strategy pattern), SWR cache, rate limiter
├── prisma/            # PrismaService + pool config (TLS to RDS)
├── redis/             # Global Redis module with graceful degradation
└── users/
prisma/
├── schema.prisma
├── migrations/
└── seed.ts            # Demo data for AUTH_MODE=local
test/
├── app.e2e-spec.ts         # Guards, Helmet, CORS, health – infrastructure doubled in memory
└── local-auth.e2e-spec.ts  # Local auth mode without any Cognito configuration
```

## Testing

- **Unit (82 tests)** – services, controllers, pricing providers, SWR cache, rate limiter, health checks, auth mode, TLS pool config.
- **HTTP e2e (15 tests)** – the real `AppModule` with `configureApp()`; PostgreSQL and Redis are replaced by in-memory doubles so the suite runs in CI without containers.

## Caching Architecture

### Overview

External pricing APIs have strict rate limits. The caching layer uses Redis
with a **stale-while-revalidate (SWR)** pattern to minimize API calls while
keeping data reasonably fresh.

```
Request → PricingCacheService.getOrFetch()
              │
              ├─ Fresh hit (within soft TTL) → return immediately
              │
              ├─ Stale hit (between soft & hard TTL)
              │     → return stale data immediately
              │     → trigger background refresh (non-blocking)
              │
              └─ Miss (past hard TTL / not cached)
                    → call external API
                    → cache result
                    → return
```

### TTL Configuration

Each API provider has tuned TTLs based on its free-tier limits:

| Provider | Free Limit | Soft TTL | Hard TTL | Rationale |
|----------|-----------|----------|----------|-----------|
| **Finnhub** quotes | 60 req/min | 15 min | 30 min | Per-symbol, rate-limited |
| **Finnhub** symbols | 60 req/min | 24 h | 48 h | Symbol list rarely changes |
| **CoinGecko** quotes | ~30 req/min | 10 min | 20 min | Batch endpoint helps |
| **CoinGecko** symbols | ~30 req/min | 12 h | 24 h | Top 250 coins are stable |
| **ExchangeRate** | 1 500 req/mo | 24 h | 48 h | Data updates once per day |
| **GoldAPI** quotes | 100 req/mo | 48 h | 7 days | Most critical — ~60 req/mo usage |

### SWR Envelope

Data is stored in Redis as a JSON envelope:

```json
{
  "d": { "symbol": "AAPL", "price": 150.25, "currency": "USD" },
  "s": 1709400000
}
```

- `d` — the cached data
- `s` — Unix timestamp (seconds) when the entry becomes stale

Redis `EX` (key expiry) is set to the hard TTL, providing automatic cleanup.

### Rate Limiter

Finnhub lacks a batch quote endpoint, so `getQuotes()` fires parallel
requests. A sliding-window rate limiter (`RateLimiter` class) ensures:

- Max **50 requests per minute** (10-request safety margin from the 60/min limit)
- Max **5 concurrent** in-flight requests

Excess requests are queued and automatically dequeued when slots open.

### Graceful Degradation

If Redis is unavailable:

- `RedisService` methods return `null` / no-op
- `PricingCacheService.getOrFetch()` falls through to the fetcher on every call
- The application remains fully functional, just without caching
