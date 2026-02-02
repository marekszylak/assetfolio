# Assetfolio

Portfolio and asset management application. Users can register (e.g. via Google), create portfolios, add assets (stocks, crypto, cash, metals), and view totals in a selected currency.

## Tech Stack

- **Monorepo**: Turborepo
- **API**: NestJS, Prisma, PostgreSQL, AWS Cognito (JWT)
- **Client**: Next.js 16, React 19, MUI, Redux Toolkit (RTK Query), AWS Amplify
- **DevOps**: Docker Compose (PostgreSQL, pgAdmin, DynamoDB Local)

## Project Structure

```
assetfolio/
├── apps/
│   ├── api/          # NestJS REST API
│   └── client/       # Next.js frontend
├── packages/
│   ├── eslint-config/    # Shared ESLint configs
│   └── typescript-config/ # Shared tsconfigs
├── docker/           # DynamoDB local data
└── docker-compose.yml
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

- `POSTGRES_*`, `PGADMIN_*` – for PostgreSQL and pgAdmin
- `DATABASE_URL` – Prisma connection string
- `API_PORT`, `CORS_ORIGIN` – API settings
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` – client URLs
- `AWS_COGNITO_*` – Cognito User Pool (region, pool ID, client ID, domain for OAuth)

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
| DynamoDB Local | 8000 | NoSQL (for future use) |
| DynamoDB Admin | 8001 | DynamoDB admin UI |

## Planned Features

- External APIs for real-time asset prices
- GraphQL API
- DynamoDB for cached prices / preferences
- CI/CD (GitLab, Docker, Kubernetes, AWS)

## License

Private / UNLICENSED
