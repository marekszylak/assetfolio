# Assetfolio API

NestJS REST API for the Assetfolio portfolio management application.

## Features

- **Auth**: JWT validation via AWS Cognito (jwks-rsa)
- **Users**: Sync Cognito users to PostgreSQL on `GET /auth/me`
- **Portfolios**: CRUD for user portfolios
- **Assets**: CRUD for assets within portfolios (STOCK, CRYPTO, CASH, METAL)
- **Security**: Helmet, CORS, ValidationPipe (whitelist, forbidNonWhitelisted)

## Tech Stack

- NestJS 11
- Prisma + PostgreSQL
- Passport JWT + jwks-rsa (Cognito)
- class-validator, class-transformer

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `API_PORT` | Server port (default: 4000) |
| `CORS_ORIGIN` | Allowed origin (e.g. http://localhost:3000) |
| `AWS_COGNITO_REGION` | Cognito region |
| `AWS_COGNITO_USER_POOL_ID` | User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | App client ID |

## Scripts

```bash
# Development
pnpm dev          # or: pnpm start:dev

# Build
pnpm build

# Production
pnpm start:prod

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

### Public

- `GET /` – Health check

### Auth (JWT required)

- `GET /auth/me` – Current user (syncs from Cognito)

### Portfolios (JWT required)

- `GET /portfolios` – List user portfolios
- `POST /portfolios` – Create portfolio
- `GET /portfolios/:id` – Get portfolio with assets
- `PATCH /portfolios/:id` – Update portfolio
- `DELETE /portfolios/:id` – Delete portfolio

### Assets (JWT required)

- `POST /portfolios/:id/assets` – Add asset
- `PATCH /portfolios/:portfolioId/assets/:assetId` – Update asset
- `DELETE /portfolios/:portfolioId/assets/:assetId` – Delete asset

## Project Structure

```
src/
├── auth/           # Cognito JWT strategy, guards, decorators
├── portfolios/     # Portfolios + assets CRUD
├── users/          # User service (internal)
├── prisma/         # Prisma module & service
├── app.module.ts
└── main.ts
```
