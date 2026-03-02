# Assetfolio API

NestJS REST API for the Assetfolio portfolio management application.

## Features

- **Auth**: JWT validation via AWS Cognito (jwks-rsa)
- **Users**: Sync Cognito users to PostgreSQL on `GET /auth/me`
- **Portfolios**: CRUD for user portfolios
- **Assets**: CRUD with symbol validation and per-type limits
- **Pricing**: External API integration with Redis-backed caching
- **Cache**: Redis with stale-while-revalidate pattern and per-provider TTLs
- **Rate Limiting**: Sliding-window throttler for Finnhub API
- **Security**: Helmet, CORS, ValidationPipe (whitelist, forbidNonWhitelisted)
- **Docs**: Swagger UI at `/api/docs`

## Tech Stack

- NestJS 11, Prisma + PostgreSQL, Redis (ioredis)
- Passport JWT + jwks-rsa (Cognito)
- class-validator, class-transformer
- @nestjs/swagger

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `API_PORT` | Server port (default: 4000) |
| `CORS_ORIGIN` | Allowed origin |
| `REDIS_HOST` | Redis host (default: localhost) |
| `REDIS_PORT` | Redis port (default: 6379) |
| `AWS_COGNITO_REGION` | Cognito region |
| `AWS_COGNITO_USER_POOL_ID` | User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | App client ID |
| `FINNHUB_API_KEY` | Finnhub free API key (stocks) |
| `COINGECKO_API_KEY` | CoinGecko demo API key (crypto) |
| `GOLDAPI_KEY` | GoldAPI.io free key (metals, optional) |

## Scripts

```bash
pnpm dev          # Development
pnpm build        # Build
pnpm start:prod   # Production

# Database
pnpm prisma generate
pnpm prisma db push
pnpm prisma migrate dev

# Tests
pnpm test
pnpm test:cov
pnpm test:e2e
```

## API Endpoints

### Health (public)

- `GET /` – Health check

### Auth (JWT required)

- `GET /auth/me` – Current user
- `DELETE /auth/account` – Delete account

### Portfolios (JWT required)

- `GET /portfolios` – List user portfolios
- `POST /portfolios` – Create portfolio
- `GET /portfolios/:id` – Get portfolio with assets
- `PATCH /portfolios/:id` – Update portfolio
- `DELETE /portfolios/:id` – Delete portfolio

### Assets (JWT required)

- `POST /portfolios/:id/assets` – Add asset (validated symbol + per-type limit)
- `PATCH /portfolios/:id/assets/:assetId` – Update asset
- `DELETE /portfolios/:id/assets/:assetId` – Delete asset

### Pricing (JWT required)

- `GET /pricing/symbols?type=STOCK&search=AAPL` – Search available symbols
- `POST /pricing/quotes` – Batch price quotes
- `GET /pricing/exchange-rate?from=EUR&to=USD` – Exchange rate
- `GET /pricing/portfolio-value/:portfolioId` – Total portfolio value in USD

## Architecture

```
src/
├── assets/         # Asset CRUD + validation
├── auth/           # Cognito JWT strategy, guards, decorators
├── portfolios/     # Portfolio CRUD
├── pricing/        # External API providers (strategy pattern)
│   ├── providers/  # Finnhub, CoinGecko, ExchangeRate, GoldAPI
│   ├── cache/      # Redis-backed TTL cache with SWR
│   ├── utils/      # Rate limiter
│   └── interfaces/ # PriceProvider contract
├── redis/          # Global Redis module (ioredis)
├── users/          # User service
├── prisma/         # Prisma module & service
├── app.module.ts
└── main.ts         # Bootstrap + Swagger setup
```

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
