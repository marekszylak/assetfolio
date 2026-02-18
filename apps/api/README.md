# Assetfolio API

NestJS REST API for the Assetfolio portfolio management application.

## Features

- **Auth**: JWT validation via AWS Cognito (jwks-rsa)
- **Users**: Sync Cognito users to PostgreSQL on `GET /auth/me`
- **Portfolios**: CRUD for user portfolios
- **Assets**: CRUD with symbol validation and per-type limits
- **Pricing**: External API integration (CoinGecko, Open ExchangeRate API, Finnhub) with in-memory caching
- **Security**: Helmet, CORS, ValidationPipe (whitelist, forbidNonWhitelisted)
- **Docs**: Swagger UI at `/api/docs`

## Tech Stack

- NestJS 11, Prisma + PostgreSQL
- Passport JWT + jwks-rsa (Cognito)
- class-validator, class-transformer
- @nestjs/swagger

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `API_PORT` | Server port (default: 4000) |
| `CORS_ORIGIN` | Allowed origin |
| `AWS_COGNITO_REGION` | Cognito region |
| `AWS_COGNITO_USER_POOL_ID` | User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | App client ID |
| `FINNHUB_API_KEY` | Finnhub free API key (stocks) |
| `COINGECKO_API_KEY` | CoinGecko demo API key (crypto) |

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
- `GET /pricing/portfolio-value/:portfolioId` – Total portfolio value in USD

## Architecture

```
src/
├── assets/         # Asset CRUD + validation
├── auth/           # Cognito JWT strategy, guards, decorators
├── portfolios/     # Portfolio CRUD
├── pricing/        # External API providers (strategy pattern)
│   ├── providers/  # CoinGecko, Open ExchangeRate API, Finnhub
│   ├── cache/      # In-memory TTL cache
│   └── interfaces/ # PriceProvider contract
├── users/          # User service
├── prisma/         # Prisma module & service
├── app.module.ts
└── main.ts         # Bootstrap + Swagger setup
```
