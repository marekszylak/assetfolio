# Assetfolio

Portfolio and asset management application. Users can register (e.g. via Google), create portfolios, add assets (stocks, crypto, cash, metals), view real-time prices, and see allocation via a D3 pie chart.

## Tech Stack

- **Monorepo**: Turborepo
- **API**: NestJS, Prisma, PostgreSQL, AWS Cognito (JWT), Swagger
- **Client**: Next.js 16, React 19, MUI, Redux Toolkit (RTK Query), D3.js, AWS Amplify
- **Pricing**: CoinGecko (crypto), Open ExchangeRate API (forex), Finnhub (stocks), GoldAPI.io (metals)
- **Cache**: Redis 7 (ioredis) with stale-while-revalidate pattern
- **DevOps**: Docker Compose (PostgreSQL, pgAdmin, Redis, DynamoDB Local)

## Project Structure

```
assetfolio/
├── apps/
│   ├── api/          # NestJS REST API
│   └── client/       # Next.js frontend
├── packages/
│   ├── eslint-config/    # Shared ESLint configs
│   └── typescript-config/ # Shared tsconfigs
├── docker/               # DynamoDB local data
└── docker-compose.yml    # PostgreSQL, pgAdmin, Redis, DynamoDB Local
```

## Prerequisites

- Node.js >= 18
- pnpm 9
- Docker & Docker Compose (for local DBs)

## Quick Start

### 1. Install dependencies

```bash
pnpm install
```

### 2. Environment variables

Copy `.env.example` to `.env` and fill in:

- `POSTGRES_*`, `PGADMIN_*` – PostgreSQL and pgAdmin
- `DATABASE_URL` – Prisma connection string
- `API_PORT`, `CORS_ORIGIN` – API settings
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` – client URLs
- `AWS_COGNITO_*` – Cognito User Pool
- `REDIS_HOST`, `REDIS_PORT` – Redis connection (default `localhost:6379`)
- `FINNHUB_API_KEY` – free key from [finnhub.io](https://finnhub.io) (stocks)
- `COINGECKO_API_KEY` – free demo key from [coingecko.com](https://www.coingecko.com/en/api) (crypto)
- `GOLDAPI_KEY` – *(optional)* free key from [goldapi.io](https://www.goldapi.io) (metals; if not set, metals show amount without price)

### 3. Start databases

```bash
docker-compose up -d
```

### 4. Database setup (API)

```bash
cd apps/api
pnpm prisma db push   # or: pnpm prisma migrate deploy
pnpm prisma generate
```

### 5. Run development

From project root:

```bash
pnpm dev
```

- API: http://localhost:4000
- Client: http://localhost:3000
- Swagger Docs: http://localhost:4000/api/docs

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Run API + client in dev mode |
| `pnpm build` | Build all apps |
| `pnpm lint` | Lint all packages |
| `pnpm format` | Format code with Prettier |

## Docker Services

| Service | Port | Description |
|---------|------|-------------|
| PostgreSQL | 5432 | Main SQL database |
| pgAdmin | 5050 | PostgreSQL admin UI |
| Redis | 6379 | Cache (pricing data, SWR) |
| DynamoDB Local | 8000 | NoSQL (for future use) |
| DynamoDB Admin | 8001 | DynamoDB admin UI |

## Features

- Authentication via AWS Cognito (email + Google OAuth)
- Portfolio CRUD with asset management
- Real-time asset pricing (stocks, crypto, forex, metals)
- Redis-backed pricing cache with stale-while-revalidate (survives restarts)
- Rate-limited external API calls (sliding-window throttler for Finnhub)
- Symbol validation (only add assets available from external APIs)
- Per-type asset limits (50 stocks, 30 crypto, 15 currencies, 4 metals per portfolio)
- Purchase date tracking per asset (defaults to today, user-editable)
- D3 pie chart showing portfolio allocation
- Swagger API documentation

## Pricing API Limits & Cache Strategy

| API | Free Tier Limit | Cache (Soft / Hard TTL) |
|-----|-----------------|-------------------------|
| Finnhub (stocks) | 60 req/min | 15 min / 30 min |
| CoinGecko (crypto) | ~30 req/min | 10 min / 20 min |
| Open ExchangeRate (forex) | 1 500 req/month | 24 h / 48 h |
| GoldAPI.io (metals) | 100 req/month | 48 h / 7 days |

Cache uses a **stale-while-revalidate** pattern: stale data is returned immediately while a background refresh happens, so users never wait for slow API calls.

## Planned Features

- GraphQL API
- DynamoDB for historical prices / preferences
- CI/CD (GitHub Actions, Docker, Kubernetes, AWS)

## License

Private / UNLICENSED
