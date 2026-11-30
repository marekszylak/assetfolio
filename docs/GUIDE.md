# Assetfolio — Complete Developer Guide

> This document is a detailed walkthrough of the **Assetfolio** project — a portfolio and asset management web application.

---

## Table of Contents

1. [What does this application do?](#1-what-does-this-application-do)
2. [High-level architecture](#2-high-level-architecture)
3. [Directory structure](#3-directory-structure)
4. [Technologies and libraries — detailed overview](#4-technologies-and-libraries--detailed-overview)
   - 4.1 [Monorepo: Turborepo + pnpm](#41-monorepo-turborepo--pnpm)
   - 4.2 [Backend: NestJS](#42-backend-nestjs)
   - 4.3 [Database: Prisma + PostgreSQL](#43-database-prisma--postgresql)
   - 4.4 [Cache: Redis + ioredis](#44-cache-redis--ioredis)
   - 4.5 [Authentication: AWS Cognito + Passport JWT](#45-authentication-aws-cognito--passport-jwt)
   - 4.6 [Frontend: Next.js 16 + React 19](#46-frontend-nextjs-16--react-19)
   - 4.7 [UI: Material UI (MUI)](#47-ui-material-ui-mui)
   - 4.8 [State management: Redux Toolkit + RTK Query](#48-state-management-redux-toolkit--rtk-query)
   - 4.9 [Charts: D3.js](#49-charts-d3js)
   - 4.10 [API documentation: Swagger](#410-api-documentation-swagger)
   - 4.11 [Validation: class-validator + class-transformer](#411-validation-class-validator--class-transformer)
   - 4.12 [Security: Helmet + CORS](#412-security-helmet--cors)
   - 4.13 [Docker and Docker Compose](#413-docker-and-docker-compose)
   - 4.14 [Testing tools: Jest, Testing Library, Cypress, Storybook + Vitest](#414-testing-tools-jest-testing-library-cypress-storybook--vitest)
   - 4.15 [CI/CD: GitLab CI and security gates](#415-cicd-gitlab-ci-and-security-gates)
   - 4.16 [Infrastructure as Code: Terraform](#416-infrastructure-as-code-terraform)
5. [Backend — detailed overview](#5-backend--detailed-overview)
   - 5.1 [Entry point: main.ts](#51-entry-point-maints)
   - 5.2 [Root module: AppModule](#52-root-module-appmodule)
   - 5.3 [Auth module: AuthModule](#53-auth-module-authmodule)
   - 5.4 [Database module: PrismaModule](#54-database-module-prismamodule)
   - 5.5 [Cache module: RedisModule](#55-cache-module-redismodule)
   - 5.6 [Portfolios module: PortfoliosModule](#56-portfolios-module-portfoliosmodule)
   - 5.7 [Assets module: AssetsModule](#57-assets-module-assetsmodule)
   - 5.8 [Pricing module: PricingModule](#58-pricing-module-pricingmodule)
   - 5.9 [Users module: UsersModule](#59-users-module-usersmodule)
   - 5.10 [Health checks: liveness and readiness](#510-health-checks-liveness-and-readiness)
6. [Database — Prisma and PostgreSQL](#6-database--prisma-and-postgresql)
   - 6.1 [Database schema](#61-database-schema)
   - 6.2 [How to add a new table](#62-how-to-add-a-new-table)
7. [Cache — Redis and the SWR strategy](#7-cache--redis-and-the-swr-strategy)
   - 7.1 [How SWR caching works](#71-how-swr-caching-works)
   - 7.2 [TTL for each API](#72-ttl-for-each-api)
   - 7.3 [Rate Limiter](#73-rate-limiter)
8. [Frontend — detailed overview](#8-frontend--detailed-overview)
   - 8.1 [Routing and page structure](#81-routing-and-page-structure)
   - 8.2 [Layout and providers](#82-layout-and-providers)
   - 8.3 [Frontend authentication](#83-frontend-authentication)
   - 8.4 [Redux Store and apiSlice](#84-redux-store-and-apislice)
   - 8.5 [Dashboard components](#85-dashboard-components)
   - 8.6 [useDashboard hook](#86-usedashboard-hook)
   - 8.7 [Contexts (Settings, Notification, Auth)](#87-contexts-settings-notification-auth)
   - 8.8 [Internationalization (i18n)](#88-internationalization-i18n)
   - 8.9 [Theming](#89-theming)
   - 8.10 [Pure view logic (src/lib)](#810-pure-view-logic-srclib)
   - 8.11 [Accessibility (WCAG 2.2 AA)](#811-accessibility-wcag-22-aa)
9. [How to add new features](#9-how-to-add-new-features)
   - 9.1 [New backend endpoint](#91-new-backend-endpoint)
   - 9.2 [New frontend page](#92-new-frontend-page)
   - 9.3 [New React component](#93-new-react-component)
   - 9.4 [New database table](#94-new-database-table)
   - 9.5 [New pricing provider (external API)](#95-new-pricing-provider-external-api)
   - 9.6 [New RTK Query hook](#96-new-rtk-query-hook)
   - 9.7 [New translation (i18n)](#97-new-translation-i18n)
10. [Running the project](#10-running-the-project)
11. [Testing](#11-testing)
12. [Environment variables](#12-environment-variables)
13. [Useful commands](#13-useful-commands)

---

## 1. What does this application do?

**Assetfolio** is a web application for managing investment portfolios. Users can:

- **Register / log in** via AWS Cognito (email + password or Google OAuth) — or, in local development (`AUTH_MODE=local`), with a single click as a demo user, without any AWS account
- **Create portfolios** (e.g. "Savings", "Retirement Fund", "High Risk")
- **Add assets** to portfolios — 4 types:
  - **STOCK** — stocks (data from Finnhub)
  - **CRYPTO** — cryptocurrencies (data from CoinGecko)
  - **CASH** — currencies/cash (data from Open ExchangeRate API)
  - **METAL** — precious metals: gold, silver, platinum, palladium (data from GoldAPI.io)
- **View live prices** — fetched from external APIs and cached in Redis
- **View portfolio allocation** on pie charts and bar charts (D3.js)
- **Edit and delete** portfolios and assets
- **Change settings** — theme (light/dark/system), language (EN/PL), display currency, date format, panel order
- **Use the app with keyboard and screen reader only** — the UI targets WCAG 2.2 AA (see [8.11](#811-accessibility-wcag-22-aa))

---

## 2. High-level architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│  Next.js 16 + React 19 + MUI + Redux (RTK Query)       │
│  AWS Amplify (Cognito auth) — skipped in local mode     │
│                                                         │
│  http://localhost:3000                                  │
└────────────────┬────────────────────────────────────────┘
                 │  HTTP (REST API)
                 │  Authorization: Bearer <JWT id_token>
                 │  (local mode: Bearer local-dev-token)
                 ▼
┌─────────────────────────────────────────────────────────┐
│                     NestJS API                          │
│                                                         │
│  Passport JWT (Cognito JWKS) → Guards → Controllers     │
│  → Services → Prisma ORM → PostgreSQL                   │
│  → PricingService → Providers → External APIs           │
│  → Redis Cache (SWR)                                    │
│                                                         │
│  http://localhost:4000                                  │
│  Swagger: http://localhost:4000/api/docs                │
│  Health:  /health/live, /health/ready                   │
└──────────┬───────────┬───────────┬──────────────────────┘
           │           │           │
           ▼           ▼           ▼
     ┌──────────┐ ┌─────────┐ ┌─────────────────────────┐
     │PostgreSQL│ │  Redis  │ │    External APIs         │
     │  :5432   │ │  :6379  │ │  Finnhub, CoinGecko,    │
     │          │ │         │ │  ExchangeRate, GoldAPI   │
     └──────────┘ └─────────┘ └─────────────────────────┘
```

**Request flow** (example: user opens the dashboard):

1. Browser → Next.js renders the page → React calls `useGetPortfoliosQuery()`
2. RTK Query sends `GET /portfolios` with the JWT token in the header
3. NestJS: `JwtAuthGuard` verifies the token against AWS Cognito (JWKS) — or, with `AUTH_MODE=local`, only compares it with the fixed local token and maps the request to the demo user (see [5.3](#53-auth-module-authmodule))
4. `PortfoliosController.findAll()` → `PortfoliosService.findAll()` → Prisma → PostgreSQL
5. Response returns to the frontend → Redux stores the data → React re-renders components

---

## 3. Directory structure

```
assetfolio/                        ← Monorepo root
├── apps/
│   ├── api/                       ← Backend (NestJS)
│   │   ├── prisma/
│   │   │   ├── schema.prisma      ← Database table definitions
│   │   │   ├── migrations/        ← SQL migrations (applied with `prisma migrate deploy`)
│   │   │   └── seed.ts            ← Idempotent demo data for local mode
│   │   ├── prisma.config.ts       ← Prisma 7 config (schema, migrations path, DATABASE_URL)
│   │   ├── test/                  ← HTTP e2e tests (app.e2e-spec.ts, local-auth.e2e-spec.ts)
│   │   ├── Dockerfile             ← Production image (non-root, HEALTHCHECK, RDS CA bundle)
│   │   ├── src/
│   │   │   ├── main.ts            ← Entry point (bootstrap + Swagger)
│   │   │   ├── app.setup.ts       ← Shared HTTP setup: helmet, CORS, ValidationPipe, shutdown hooks
│   │   │   ├── app.module.ts      ← Root NestJS module
│   │   │   ├── app.controller.ts  ← Health endpoints (/, /health/live, /health/ready)
│   │   │   ├── app.service.ts     ← Liveness / readiness logic
│   │   │   ├── auth/              ← Authentication (Cognito JWT or local mode)
│   │   │   │   ├── auth-mode.ts   ← AUTH_MODE resolution, local token, demo user
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── strategies/
│   │   │   │   │   └── cognito-jwt.strategy.ts
│   │   │   │   ├── guards/
│   │   │   │   │   └── jwt-auth.guard.ts
│   │   │   │   └── decorators/
│   │   │   │       ├── public.decorator.ts
│   │   │   │       └── current-user.decorator.ts
│   │   │   ├── prisma/            ← Database module
│   │   │   │   ├── prisma.module.ts
│   │   │   │   ├── prisma.service.ts
│   │   │   │   └── pool-config.ts ← pg pool config, TLS verification for Amazon RDS
│   │   │   ├── redis/             ← Redis cache module
│   │   │   │   ├── redis.module.ts
│   │   │   │   └── redis.service.ts
│   │   │   ├── portfolios/        ← Portfolio CRUD
│   │   │   │   ├── portfolios.module.ts
│   │   │   │   ├── portfolios.controller.ts
│   │   │   │   ├── portfolios.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-portfolio.dto.ts
│   │   │   │       └── update-portfolio.dto.ts
│   │   │   ├── assets/            ← Asset CRUD
│   │   │   │   ├── assets.module.ts
│   │   │   │   ├── assets.controller.ts
│   │   │   │   ├── assets.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-asset.dto.ts
│   │   │   │       └── update-asset.dto.ts
│   │   │   ├── users/             ← User management
│   │   │   │   ├── users.module.ts
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-user.dto.ts
│   │   │   │       └── update-user.dto.ts
│   │   │   ├── pricing/           ← External API price fetching
│   │   │   │   ├── pricing.module.ts
│   │   │   │   ├── pricing.controller.ts
│   │   │   │   ├── pricing.service.ts
│   │   │   │   ├── interfaces/
│   │   │   │   │   └── price-provider.interface.ts
│   │   │   │   ├── providers/
│   │   │   │   │   ├── finnhub.provider.ts       ← Stocks
│   │   │   │   │   ├── coingecko.provider.ts     ← Crypto
│   │   │   │   │   ├── exchange-rate.provider.ts ← Forex
│   │   │   │   │   └── goldapi.provider.ts       ← Precious metals
│   │   │   │   ├── cache/
│   │   │   │   │   └── pricing-cache.service.ts  ← SWR cache logic
│   │   │   │   ├── utils/
│   │   │   │   │   └── rate-limiter.ts           ← Request throttler
│   │   │   │   └── dto/
│   │   │   │       └── batch-quote.dto.ts
│   │   │   └── generated/prisma/  ← Auto-generated Prisma client (do not edit!)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── nest-cli.json
│   │
│   └── client/                    ← Frontend (Next.js)
│       ├── .storybook/            ← Storybook 10 config (main.ts, preview.tsx)
│       ├── cypress/               ← Cypress E2E (e2e/*.cy.ts, support/apiMock.ts, support/auth.ts)
│       ├── .env.e2e               ← Fake, non-secret config used only by E2E builds
│       ├── Dockerfile             ← Production image (standalone Next.js, HEALTHCHECK)
│       ├── jest.config.ts         ← Unit / component tests (jsdom)
│       ├── vitest.config.ts       ← Storybook stories as browser tests (Playwright + axe)
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx     ← Root layout (providers, skip link, <html lang> sync)
│       │   │   ├── page.tsx       ← Dashboard (main page)
│       │   │   ├── globals.css    ← Global CSS styles
│       │   │   └── login/
│       │   │       └── page.tsx   ← Login page (Cognito Authenticator or local demo sign-in)
│       │   ├── components/
│       │   │   ├── AppThemeProvider.tsx  ← Applies the MUI theme, global focus / reduced-motion CSS
│       │   │   ├── AuthGuard.tsx        ← Route protection
│       │   │   ├── ConfirmDialog.tsx    ← Confirmation dialog (role="alertdialog")
│       │   │   ├── PageLoader.tsx       ← Loading indicator
│       │   │   ├── a11y/                ← SkipLink.tsx, HtmlLang.tsx
│       │   │   ├── *.stories.tsx        ← Storybook stories live next to components
│       │   │   └── dashboard/           ← Dashboard components
│       │   │       ├── AllocationChart.tsx
│       │   │       ├── AssetForm.tsx
│       │   │       ├── AssetTable.tsx
│       │   │       ├── BarChartView.tsx
│       │   │       ├── PieChartView.tsx
│       │   │       ├── CreatePortfolioDialog.tsx
│       │   │       ├── DashboardAppBar.tsx
│       │   │       ├── DashboardAssetsTable.tsx
│       │   │       ├── ManagePortfolioDialog.tsx
│       │   │       ├── PortfolioCard.tsx
│       │   │       ├── PortfolioFilter.tsx
│       │   │       ├── PortfolioList.tsx
│       │   │       ├── SettingsDrawer.tsx
│       │   │       ├── assetTypeStyles.ts  ← d3-free colours / labels per asset type
│       │   │       ├── chartConstants.ts   ← d3 helpers: tooltips, gradients, aria labels
│       │   │       ├── __tests__/          ← Jest tests for dashboard components
│       │   │       └── index.ts         ← Barrel export
│       │   ├── contexts/
│       │   │   ├── AuthContext.tsx       ← Authentication state (Cognito or local session)
│       │   │   ├── SettingsContext.tsx   ← User preferences
│       │   │   └── NotificationContext.tsx ← Snackbar/notifications
│       │   ├── hooks/
│       │   │   ├── useDashboard.ts      ← Dashboard logic
│       │   │   └── useTranslation.ts    ← Translation hook
│       │   ├── i18n/
│       │   │   ├── en.ts               ← English translations
│       │   │   └── pl.ts               ← Polish translations
│       │   ├── lib/
│       │   │   ├── auth-config.ts      ← AWS Amplify configuration (skipped in local mode)
│       │   │   ├── authMode.ts         ← IS_LOCAL_AUTH, local token, local session flag
│       │   │   ├── portfolioValuation.ts ← Pure valuation logic (prices, values, percentages)
│       │   │   ├── chartData.ts        ← Pure aggregation of valuation rows into chart data
│       │   │   ├── escapeHtml.ts       ← HTML escaping for D3 tooltips (XSS)
│       │   │   ├── motion.ts           ← prefers-reduced-motion helpers
│       │   │   └── a11y.ts             ← visuallyHidden style
│       │   ├── theme/
│       │   │   └── createAppTheme.ts   ← MUI theme factory (light / dark)
│       │   ├── store/
│       │   │   ├── store.ts            ← Redux store
│       │   │   ├── apiSlice.ts         ← RTK Query — API endpoints
│       │   │   └── StoreProvider.tsx   ← Redux Provider
│       │   ├── stories/                ← Storybook intro page + shared story fixtures
│       │   ├── test/                   ← Jest helpers (render with providers, fixtures)
│       │   ├── assets/                 ← Images (backgrounds, vault)
│       │   └── constants/
│       │       └── assetTypes.ts       ← Asset type constants
│       ├── package.json
│       ├── next.config.ts
│       └── tsconfig.json
│
├── packages/
│   ├── eslint-config/             ← @repo/eslint-config — preset for future shared packages (not used by the apps)
│   └── typescript-config/         ← @repo/typescript-config — preset for future shared packages (not used by the apps)
│
├── infra/
│   └── terraform/                 ← AWS infrastructure (VPC, EC2, RDS, Cognito, monitoring)
│
├── docker/
│   └── dynamodb/                  ← Local DynamoDB data (bind mount, `tools` profile only)
│
├── docs/
│   ├── PORADNIK.md                ← Polish version of this guide
│   ├── GUIDE.md                   ← This file!
│   └── DEPLOYMENT.md / WDROZENIE.md ← Production deployment (EN / PL)
│
├── docker-compose.yml             ← Local dev services (PostgreSQL + Redis; extra tools behind a profile)
├── docker-compose.ec2.yml         ← Production on EC2 (prebuilt images from the registry)
├── docker-compose.prod.yml        ← Self-contained production stack built from source
├── .github/workflows/ci.yml       ← same pipeline on GitHub Actions
├── .gitlab-ci.yml                 ← CI/CD pipeline (tests, security scans, build, deploy)
├── .gitleaksignore                ← Reviewed Gitleaks false positives
├── turbo.json                     ← Turborepo configuration
├── pnpm-workspace.yaml            ← pnpm workspace definitions
├── package.json                   ← Root package.json (monorepo scripts)
├── .env.example                   ← Example environment variables
└── .gitignore
```

---

## 4. Technologies and libraries — detailed overview

### 4.1 Monorepo: Turborepo + pnpm

**What is a monorepo?** — A single Git repository containing multiple related projects (here: `apps/api`, `apps/client`, `packages/*`). Instead of having separate repositories for backend and frontend, everything lives in one place.

`packages/eslint-config` (`@repo/eslint-config`) and `packages/typescript-config` (`@repo/typescript-config`) are presets kept for future shared packages; neither app depends on them today — `apps/api` and `apps/client` each have their own `eslint.config.mjs` and `tsconfig.json`.

**Turborepo** (`turbo.json`) — a tool for managing monorepos. Its main responsibilities:
- Runs scripts in all packages simultaneously (`pnpm dev` starts API and Client in parallel)
- Caches build outputs (if nothing changed, it won't rebuild)
- Respects inter-package dependencies (`dependsOn: ["^build"]` = build dependencies first)

**pnpm** — a package manager (like npm, but faster and more disk-efficient). The `pnpm-workspace.yaml` file tells pnpm that `apps/*` and `packages/*` are workspaces:

```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

**How it works in practice:**
```bash
# From the root — runs dev in ALL apps in parallel
pnpm dev

# In a specific app only
cd apps/api && pnpm dev

# Install a dependency in a specific workspace
pnpm --filter api add ioredis
```

### 4.2 Backend: NestJS

**NestJS** (version 11, `@nestjs/core` `^11.2.9`) is a framework for building server-side Node.js applications. Inspired by Angular, it uses:

- **Modules** (`@Module`) — group related code (controllers, services)
- **Controllers** (`@Controller`) — handle HTTP requests (endpoints)
- **Services** (`@Injectable`) — business logic
- **Dependency Injection (DI)** — NestJS automatically creates class instances and "injects" them where needed

**Example from the project** — `PortfoliosController` (handles HTTP requests):

```typescript
// src/portfolios/portfolios.controller.ts
@Controller('portfolios')              // Base URL: /portfolios
export class PortfoliosController {
  constructor(
    private readonly portfoliosService: PortfoliosService,  // ← DI: NestJS creates instance automatically
  ) {}

  @Post()                              // POST /portfolios
  create(
    @CurrentUser('userId') userId: string,   // ← Decorator: extracts userId from JWT
    @Body() dto: CreatePortfolioDto,         // ← Decorator: parses request body
  ) {
    return this.portfoliosService.create(userId, dto);  // ← Delegates to service
  }

  @Get()                               // GET /portfolios
  findAll(@CurrentUser('userId') userId: string) {
    return this.portfoliosService.findAll(userId);
  }
}
```

**`PortfoliosService`** (business logic):

```typescript
// src/portfolios/portfolios.service.ts
@Injectable()
export class PortfoliosService {
  constructor(private readonly prisma: PrismaService) {}  // ← DI: receives the database client

  async create(userId: string, dto: CreatePortfolioDto) {
    return this.prisma.portfolio.create({
      data: { name: dto.name, userId },
    });
  }

  async findAll(userId: string) {
    return this.prisma.portfolio.findMany({
      where: { userId },
      include: { assets: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
```

**`PortfoliosModule`** (registers the controller and service):

```typescript
// src/portfolios/portfolios.module.ts
@Module({
  controllers: [PortfoliosController],   // ← Controllers handling HTTP
  providers: [PortfoliosService],        // ← Services (logic)
  exports: [PortfoliosService],          // ← Exposes service to other modules
})
export class PortfoliosModule {}
```

### 4.3 Database: Prisma + PostgreSQL

**PostgreSQL** — a relational SQL database (version 16). Locally it runs in Docker; in the EC2 production setup (`docker-compose.ec2.yml`) it is Amazon RDS (see [4.16](#416-infrastructure-as-code-terraform)).

**Prisma** (version 7, `^7.10.1`, with the `@prisma/adapter-pg` driver adapter) — an ORM (Object-Relational Mapping) for Node.js. Instead of writing raw SQL, you write:

```typescript
// Instead of: SELECT * FROM "Portfolio" WHERE "userId" = '...'
const portfolios = await prisma.portfolio.findMany({
  where: { userId: '...' },
  include: { assets: true },  // JOIN with the Asset table
});
```

**Prisma Schema** (`apps/api/prisma/schema.prisma`) — table definitions:

```prisma
model User {
  id         String     @id @default(uuid())    // Column id, UUID type, auto-generated
  email      String     @unique                 // Column email, must be unique
  cognitoSub String?    @unique                 // Optional (?) — Cognito User ID
  createdAt  DateTime   @default(now())         // Auto: creation date
  updatedAt  DateTime   @updatedAt              // Auto: last update date

  portfolios Portfolio[]                         // 1:N relation (User has many Portfolios)
}

model Portfolio {
  id        String   @id @default(uuid())
  name      String
  userId    String                              // Foreign key to User
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  assets Asset[]                                // 1:N relation
}
```

The project uses **Prisma 7**: the generated client goes to `src/generated/prisma` (gitignored, created by `prisma generate`), and the CLI reads the datasource URL and migrations path from `apps/api/prisma.config.ts` rather than from `schema.prisma`.

**`PrismaService`** — wraps the Prisma client as a NestJS service (simplified):

```typescript
// src/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    const poolConfig = buildPoolConfig(connectionString, {   // ← TLS for Amazon RDS, see 5.4
      caPath: config.get<string>('DB_SSL_CA_PATH'),
      rejectUnauthorized: config.get<string>('DB_SSL_REJECT_UNAUTHORIZED'),
    });
    const adapter = new PrismaPg(new Pool(poolConfig));
    super({ adapter });         // ← Uses the pg driver via adapter
  }

  async onModuleInit() {
    await this.$connect();      // ← Connects on application start
  }

  async onModuleDestroy() {
    await this.$disconnect();   // ← Disconnects on shutdown
  }
}
```

### 4.4 Cache: Redis + ioredis

**Redis** — an in-memory database, ideal for caching. Works as a key-value store: `key → value`. Data held in RAM = lightning-fast reads.

**ioredis** — a Redis client for Node.js (a library to connect to Redis from code).

**Why Redis instead of a plain variable in code?**
- Data survives application restarts (AOF configuration in Docker)
- Data is shared between instances (important when scaling)
- Redis automatically deletes old data (TTL = Time To Live)

**Usage example from the project:**

```typescript
// RedisService provides simple get/set/del methods
await redis.set('finnhub:quote:AAPL', { price: 150.25 }, 1800);  // Cache for 30 min
const cached = await redis.get('finnhub:quote:AAPL');              // Read
await redis.del('finnhub:quote:AAPL');                             // Delete
```

### 4.5 Authentication: AWS Cognito + Passport JWT

**AWS Cognito** — an Amazon service for user management. It handles:
- Registration (email + password)
- Login (+ Google OAuth)
- JWT tokens (JSON Web Token) — after login, Cognito issues a token

**How the authentication flow works:**

```
1. User logs in on the frontend (AWS Amplify Authenticator)
2. Cognito returns an ID Token (JWT)
3. Frontend sends the JWT in the header: Authorization: Bearer <token>
4. Backend: passport-jwt verifies the token against Cognito JWKS
5. CognitoJwtStrategy.validate() extracts data from the token and syncs user in DB
6. JwtAuthGuard passes the request through (or returns 401)
```

**Passport** — an authentication library for Node.js. In our project:

- `passport-jwt` — a strategy that validates JWT tokens
- `jwks-rsa` — fetches public keys from Cognito to verify JWT signatures

**Key files:**
- `cognito-jwt.strategy.ts` — how to verify tokens
- `jwt-auth.guard.ts` — global guard (every endpoint requires JWT unless marked `@Public()`)
- `current-user.decorator.ts` — `@CurrentUser()` decorator that extracts logged-in user data
- `auth-mode.ts` — selects the authentication mode from `AUTH_MODE`

**Local mode (`AUTH_MODE=local`)** — for development without an AWS account. Cognito and Amplify are not used at all: the client sends the fixed token `local-dev-token`, and the API maps every request carrying it to a single demo user (`demo@assetfolio.local`). The API refuses to start in this mode when `NODE_ENV=production`. Details: [5.3](#53-auth-module-authmodule) (API) and [8.3](#83-frontend-authentication) (client).

### 4.6 Frontend: Next.js 16 + React 19

Versions in `apps/client/package.json`: Next.js `16.4.5`, React `19.2.3`. Next.js builds with `output: 'standalone'` (used by the Docker image).

**React** — a library for building user interfaces from components.

**Next.js** — a framework built on top of React, adding:
- **File-based routing** — file `app/login/page.tsx` = page at `/login`
- **Server-Side Rendering (SSR)** — rendering on the server (though here we use `'use client'` everywhere)
- **Optimizations** — automatic code splitting, image optimization

**Routing example:**
```
src/app/page.tsx         →  http://localhost:3000/        (Dashboard)
src/app/login/page.tsx   →  http://localhost:3000/login   (Login)
src/app/layout.tsx       →  Layout wrapping all pages
```

### 4.7 UI: Material UI (MUI)

**MUI 7** (`@mui/material` `^7.3.7`) — a React component library (Google Material Design). Instead of writing HTML/CSS from scratch:

```tsx
// Instead of <button class="btn btn-primary">...
<Button variant="contained" color="primary" startIcon={<AddIcon />}>
  New Portfolio
</Button>

// Instead of <div class="card shadow">...
<Card>
  <CardContent>
    <Typography variant="h5">Title</Typography>
  </CardContent>
</Card>

// Dialog (modal)
<Dialog open={isOpen} onClose={handleClose}>
  <DialogTitle>Title</DialogTitle>
  <DialogContent>Content</DialogContent>
</Dialog>
```

**MUI components used in the project:** `Button`, `Card`, `Dialog`, `AppBar`, `Container`, `Box`, `Typography`, `TextField`, `Autocomplete`, `Table`, `ToggleButton`, `Drawer`, `CircularProgress`, `Fade`, `Snackbar`, `Alert`, `Menu`, `Tooltip`, `Chip`, `Paper`, `Stack`, `Divider`.

### 4.8 State management: Redux Toolkit + RTK Query

**Redux Toolkit** — application state management. **RTK Query** — a tool for fetching data from APIs (eliminates the need for manual `fetch`, `useEffect`, loading/error state).

**How RTK Query works in the project:**

```typescript
// store/apiSlice.ts — you define endpoints
export const apiSlice = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      // Automatically adds JWT token to every request
      // (in local mode: the fixed local token instead — see 8.4)
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Portfolios', 'Portfolio'],
  endpoints: (builder) => ({
    getPortfolios: builder.query<Portfolio[], void>({
      query: () => '/portfolios',
      providesTags: ['Portfolios'],
    }),
    createPortfolio: builder.mutation<Portfolio, { name: string }>({
      query: (body) => ({ url: '/portfolios', method: 'POST', body }),
      invalidatesTags: ['Portfolios'],   // ← After creating: refresh the list
    }),
    // ... more endpoints
  }),
});

// Auto-generated hooks:
export const {
  useGetPortfoliosQuery,         // GET /portfolios
  useCreatePortfolioMutation,    // POST /portfolios
  // ...
} = apiSlice;
```

**Usage in a component:**

```tsx
function Dashboard() {
  // RTK Query manages everything: loading, error, cache, refetch
  const { data: portfolios, isLoading, error } = useGetPortfoliosQuery();

  const [createPortfolio] = useCreatePortfolioMutation();

  const handleCreate = async () => {
    await createPortfolio({ name: 'My Portfolio' }).unwrap();
    // RTK Query automatically refreshes the list (invalidatesTags)
  };

  if (isLoading) return <CircularProgress />;
  return <div>{portfolios?.map(p => <div key={p.id}>{p.name}</div>)}</div>;
}
```

**Optimistic updates** — in `apiSlice.ts` some mutations (e.g. `deletePortfolio`) immediately update the Redux store **before** the server responds. If the server returns an error — the change is rolled back (`patch.undo()`):

```typescript
deletePortfolio: builder.mutation<void, string>({
  query: (id) => ({ url: `/portfolios/${id}`, method: 'DELETE' }),
  async onQueryStarted(id, { dispatch, queryFulfilled }) {
    // Immediately remove from the UI list
    const patch = dispatch(
      apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
        const idx = draft.findIndex((p) => p.id === id);
        if (idx !== -1) draft.splice(idx, 1);
      }),
    );
    try {
      await queryFulfilled;  // Wait for server response
    } catch {
      patch.undo();          // Roll back on error
    }
  },
}),
```

### 4.9 Charts: D3.js

**D3.js** — a data visualization library. In the project it draws pie charts and bar charts showing portfolio allocation.

Components: `PieChartView.tsx` (pie chart), `BarChartView.tsx` (bar chart), `AllocationChart.tsx` (wrapper with chart type toggle).

D3 operates directly on the DOM (SVG element) via `useRef` and `useEffect`:

```tsx
const svgRef = useRef<SVGSVGElement>(null);

useEffect(() => {
  const svg = d3.select(svgRef.current);
  const pie = d3.pie<DataItem>().value((d) => d.value);
  const arc = d3.arc<d3.PieArcDatum<DataItem>>()
    .innerRadius(80)
    .outerRadius(140);

  svg.selectAll('path')
    .data(pie(data))
    .join('path')
    .attr('d', arc)
    .attr('fill', (d, i) => COLORS[i]);
}, [data]);
```

**What the real chart components add on top of this sketch:**

- **Data preparation is not in the components** — `AllocationChart` calls the pure functions `buildValuationRows()` (`src/lib/portfolioValuation.ts`) and `aggregateChartData()` (`src/lib/chartData.ts`), which are unit-tested without D3 or a DOM (see [8.10](#810-pure-view-logic-srclib)).
- **XSS protection in tooltips** — tooltips are rendered with D3's `.html()`, and portfolio names, symbols and descriptions are user input. `buildTooltipHtml()` in `chartConstants.ts` passes every user-controlled value through `escapeHtml()` (`src/lib/escapeHtml.ts`).
- **Keyboard and screen-reader support** — every slice / bar gets `tabindex="0"`, `role="button"` and an `aria-label` built by `datumAriaLabel()` (e.g. symbol, type, value, share of total). Focus shows the tooltip next to the element; Enter / Space (`isActivationKey()`) triggers the same action as a click (opens the asset for editing). Purely decorative SVG parts (axes, grid, centre label) are `aria-hidden`.
- **Reduced motion** — transition durations go through `motionDuration()` (`src/lib/motion.ts`), which returns `0` when the OS requests reduced motion.
- **Bundle split** — `assetTypeStyles.ts` holds the d3-free colours and labels per asset type, so non-chart components (tables, cards) import them without pulling `d3` into their bundle; `chartConstants.ts` re-exports them together with the d3 helpers.

### 4.10 API documentation: Swagger

**Swagger** (OpenAPI) — automatically generates interactive API documentation. Available at `http://localhost:4000/api/docs`.

How it works — decorators in controllers and DTOs:

```typescript
// In controllers:
@ApiTags('Portfolios')                    // Groups under "Portfolios" section
@ApiBearerAuth()                          // Shows that JWT is required
@ApiOperation({ summary: 'Create a new portfolio' })  // Endpoint description

// In DTOs:
@ApiProperty({ example: 'My Portfolio', maxLength: 100 })  // Field description
```

Configuration in `main.ts`:

```typescript
const swaggerConfig = new DocumentBuilder()
  .setTitle('Assetfolio API')
  .setDescription('Portfolio & asset management API')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
const document = SwaggerModule.createDocument(app, swaggerConfig);
SwaggerModule.setup('api/docs', app, document);
```

### 4.11 Validation: class-validator + class-transformer

**class-validator** — validates input data using decorators. If data is invalid, NestJS automatically returns 400 Bad Request.

**class-transformer** — transforms plain JSON objects into class instances (needed so class-validator decorators work on nested objects).

```typescript
// src/assets/dto/create-asset.dto.ts
export class CreateAssetDto {
  @IsEnum(AssetType)           // Must be one of: STOCK, CRYPTO, CASH, METAL
  type: AssetType;

  @IsString()                  // Must be a string
  @IsNotEmpty()                // Cannot be empty
  @MaxLength(20)               // Max 20 characters
  symbol: string;

  @IsNumber()                  // Must be a number
  amount: number;

  @IsDateString()              // Must be a date in ISO format
  @IsOptional()                // Optional field
  purchaseDate?: string;
}
```

**ValidationPipe** in `configureApp()` (`src/app.setup.ts`, called from `main.ts`) enables validation globally:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // Strips properties not in the DTO
    forbidNonWhitelisted: true,   // Returns error if unknown property is sent
  }),
);
```

### 4.12 Security: Helmet + CORS

Both are configured in `configureApp()` in `src/app.setup.ts`. The function is shared by `main.ts` and the HTTP e2e tests (`apps/api/test/*.e2e-spec.ts`), so the tests exercise exactly the same headers, CORS and validation rules as the running server. It also calls `app.enableShutdownHooks()`, so Prisma and Redis connections are closed cleanly on `SIGTERM` (`docker stop`, redeploys).

**Helmet** — middleware that sets security HTTP headers (e.g. `X-Content-Type-Options`, `Strict-Transport-Security`). A single line of code:

```typescript
app.use(helmet());
```

**CORS** (Cross-Origin Resource Sharing) — allows the frontend (localhost:3000) to communicate with the backend (localhost:4000):

```typescript
app.enableCors({
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
});
```

### 4.13 Docker and Docker Compose

**Docker** — runs applications in isolated containers.

**Docker Compose** (`docker-compose.yml`) — defines and runs multiple containers at once. For local development only the two services the API actually needs start by default; the admin UIs and DynamoDB Local sit behind the Compose profile `tools`:

| Service | Image | Port | Started by | Description |
|---------|-------|------|------------|-------------|
| `postgres` | `postgres:16-alpine` | 5432 | default | Main SQL database (with `pg_isready` healthcheck) |
| `redis` | `redis:7-alpine` | 6379 | default | Cache: AOF persistence, `maxmemory 128mb`, `allkeys-lru` (with `redis-cli ping` healthcheck) |
| `pgadmin` | `dpage/pgadmin4` | 5050 | `--profile tools` | PostgreSQL admin panel (waits for a healthy `postgres`) |
| `dynamodb-local` | `amazon/dynamodb-local` | 8000 | `--profile tools` | NoSQL database (not used by the app code yet) |
| `dynamodb-admin` | `aaronshaf/dynamodb-admin` | 8001 | `--profile tools` | DynamoDB admin panel |

```bash
# Start PostgreSQL + Redis in the background (all the app needs)
docker compose up -d

# Additionally start pgAdmin, DynamoDB Local and its admin UI
docker compose --profile tools up -d

# Check status (incl. health)
docker compose ps

# Stop
docker compose down

# Stop and remove data (volumes)
docker compose down -v
```

> The commands use Compose v2 (`docker compose`). The legacy `docker-compose` binary accepts the same arguments.

**Volumes** — persistent data storage:
- `postgres_data` — PostgreSQL data (named volume, managed by Docker)
- `redis_data` — Redis data (AOF, survives restarts)
- `./docker/dynamodb` — DynamoDB data (bind mount, on disk in the project folder; `tools` profile only)

**Production images** (`apps/api/Dockerfile`, `apps/client/Dockerfile`) — multi-stage builds on `node:22-alpine`:

| | API image | Client image |
|---|-----------|--------------|
| Build | `pnpm install --frozen-lockfile`, `prisma generate`, `nest build`, `pnpm deploy --prod` | `next build` with `output: 'standalone'`; `NEXT_PUBLIC_*` / Cognito values passed as build args |
| Runtime user | `node` (non-root, files `chown`ed to it) | `nextjs` (uid 1001, non-root) |
| HEALTHCHECK | `GET /health/live` via `node -e "fetch(...)"` | `GET /login` via `node -e "fetch(...)"` |
| Hardening | corepack removed, npm upgraded (kept for `npx prisma migrate deploy`); Amazon RDS CA bundle added at `/etc/ssl/certs/rds-global-bundle.pem` (`DB_SSL_CA_PATH`) | npm, npx and corepack removed — the standalone server needs only `node` |

The production Compose files (`docker-compose.ec2.yml`, `docker-compose.prod.yml`) use `depends_on: condition: service_healthy`, so `client` starts only after `api` reports healthy, and `api` only after its dependencies (Redis; in `docker-compose.prod.yml` also PostgreSQL). Deployment steps are in `docs/DEPLOYMENT.md` (EN) / `docs/WDROZENIE.md` (PL).

### 4.14 Testing tools: Jest, Testing Library, Cypress, Storybook + Vitest

| Layer | Tool | Where | What it checks |
|-------|------|-------|----------------|
| API unit | Jest 30 + ts-jest | `apps/api/src/**/*.spec.ts` | Services, providers, cache, rate limiter, auth mode, pool config |
| API HTTP e2e | Jest + Supertest + `@nestjs/testing` | `apps/api/test/*.e2e-spec.ts` | The real `AppModule` over HTTP with Prisma / Redis replaced by mocks |
| Client unit / component | Jest 29 (jsdom) + Testing Library + `jest-axe` | `apps/client/src/**/__tests__/` | Pure logic, components, contexts; axe checks on rendered components |
| Client E2E | Cypress 15 + `@testing-library/cypress` + `cypress-axe` | `apps/client/cypress/` | Full user journeys against a production build, API stubbed |
| Component catalogue + a11y | Storybook 10 + `@storybook/addon-vitest` (Vitest 5, Playwright Chromium) | `*.stories.tsx` next to components | Every story rendered in a real browser, `play` functions run, axe WCAG A/AA violations fail the run |

Commands and details: [11. Testing](#11-testing).

### 4.15 CI/CD: GitLab CI and security gates

The pipeline is defined in `.gitlab-ci.yml`. It runs for merge requests and for `master`; stages: `test` → `build` → `scan` → `deploy`.

| Job | Stage | Runs on | What it does |
|-----|-------|---------|--------------|
| `test:lint` | test | MR + master | `pnpm lint`, client `check-types` and `check-types:e2e` |
| `test:api` | test | MR + master | API Jest with coverage, then API HTTP e2e (`test:e2e`) |
| `test:client` | test | MR + master | Client Jest with coverage (Cobertura report) |
| `test:e2e` | test | MR + master | Cypress in `cypress/included:15.21.1` (`pnpm --filter client test:e2e`) |
| `test:storybook-a11y` | test | MR + master | `pnpm --filter client test:storybook` in the Playwright image |
| `security:secrets` | test | MR + master | Gitleaks over the whole git history; reviewed false positives in `.gitleaksignore` |
| `security:sast` | test | MR + master | Semgrep (`p/typescript`, `p/nodejsscan`, `p/react`, `p/nextjs`, `p/jwt`, `p/dockerfile`), fails on WARNING and above |
| `security:dependencies` | test | MR + master | `trivy fs` — HIGH/CRITICAL fixable CVEs and misconfigurations fail the job |
| `infra:validate` | test | changes in `infra/**` | `terraform fmt -check`, `init -backend=false`, `validate` |
| `infra:checkov` | test | changes in `infra/**` | Checkov policy scan of the Terraform code |
| `build:storybook` | build | MR + master | Static Storybook build |
| `build:api`, `build:client` | build | master | Build and push Docker images to the GitLab Container Registry |
| `security:images` | scan | master | `trivy image` on the freshly built images — HIGH/CRITICAL fixable CVEs block the deploy |
| `pages` | deploy | master | Publishes Storybook on GitLab Pages |
| `deploy:production` | deploy | master, **manual** | SSH to the EC2 host, `docker compose -f docker-compose.ec2.yml ... pull api client`, then `up -d --wait` |

`up -d --wait` returns only when the containers report healthy (Docker HEALTHCHECKs, see 4.13), so a deploy that does not come up fails the job.

**GitHub Actions mirror.** GitLab is the primary remote; a GitLab push mirror copies every branch to [github.com/marekszylak/assetfolio](https://github.com/marekszylak/assetfolio), where `.github/workflows/ci.yml` runs the same jobs (same names, pinned tool images and gates). It runs on pull requests to `master` and on pushes to `master` / `develop`. Platform-specific parts:

| GitLab CI | GitHub Actions |
|-----------|----------------|
| GitLab Container Registry, `CI_REGISTRY_*` | GHCR (`ghcr.io/marekszylak/assetfolio/{api,client}`), built-in `GITHUB_TOKEN` |
| Protected CI/CD variables | Repository **Variables** (`NEXT_PUBLIC_*`, `AWS_COGNITO_*` – public build-time values) and **Secrets** (`EC2_SSH_KEY`, `EC2_HOST`, `EC2_USER`) |
| GitLab SAST report | Semgrep and Gitleaks SARIF in **Security → Code scanning** |
| GitLab Pages | GitHub Pages (`actions/deploy-pages`, Settings → Pages → Source: GitHub Actions) |
| `when: manual` deploy | `production` environment with a required reviewer |
| `rules: changes: infra/**` | `dorny/paths-filter` |

The GitHub deploy exports `ASSETFOLIO_API_IMAGE` / `ASSETFOLIO_CLIENT_IMAGE` pointing at the GHCR images of the deployed commit; these override `.env.production`, so either platform can deploy without editing the host.

### 4.16 Infrastructure as Code: Terraform

`infra/terraform` describes the AWS environment the app is deployed to: one Docker host (EC2) behind Cloudflare, RDS PostgreSQL in private subnets, Cognito, and CloudWatch alarms. Modules:

| Module | Contents |
|--------|----------|
| `network` | VPC, 2 public + 2 private subnets, IGW, route tables (RDS subnets have no internet route) |
| `app-host` | EC2 (Amazon Linux 2023), Elastic IP, security group, IAM role; IMDSv2 only, encrypted gp3, SSM Session Manager |
| `database` | RDS PostgreSQL, password in Secrets Manager, `rds.force_ssl`, backups |
| `cognito` | User pool, Hosted UI domain, SPA client without secret, optional Google IdP |
| `monitoring` | SNS topic + CloudWatch alarms (EC2 status / CPU, RDS CPU / free storage) |

Environments are selected with `envs/staging.tfvars` / `envs/production.tfvars`, remote state with `backend/*.s3.tfbackend.example`. Usage and quality gates are documented in `infra/terraform/README.md`.

---

## 5. Backend — detailed overview

### 5.1 Entry point: main.ts

`src/main.ts` is the startup file. It creates the NestJS application, calls `configureApp(app)` from `src/app.setup.ts` and then:

1. `configureApp()` — **Helmet** (security headers), **CORS** (frontend access), global **ValidationPipe** (DTO validation) and **shutdown hooks** (clean disconnect on `SIGTERM`)
2. **Swagger** — API documentation at `/api/docs`
3. **Listens** on the port from `API_PORT` (default 4000)

Keeping the cross-cutting setup in `configureApp()` lets the e2e tests build the app with exactly the same configuration as production (see [4.12](#412-security-helmet--cors)).

### 5.2 Root module: AppModule

`AppModule` imports all other modules and configures:

```typescript
@Module({
  imports: [
    PrismaModule,              // Database (global)
    RedisModule,               // Cache (global)
    ConfigModule.forRoot({     // Environment variables
      isGlobal: true,          // Available everywhere
      envFilePath: [           // Looks for .env in two locations
        resolve(process.cwd(), '../../.env'),   // Monorepo root
        resolve(process.cwd(), '.env'),          // apps/api/
      ],
    }),
    AuthModule,                // Authentication
    PortfoliosModule,          // Portfolios
    AssetsModule,              // Assets
    PricingModule,             // Prices from external APIs
    UsersModule,               // Users
  ],
  controllers: [AppController], // Health endpoints (see 5.10)
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },  // ← Global JWT guard
  ],
})
export class AppModule {}
```

**Key point:** `APP_GUARD` with `JwtAuthGuard` means **every endpoint requires JWT by default**. To make an endpoint public, you must add the `@Public()` decorator.

### 5.3 Auth module: AuthModule

**Files:**
- `auth-mode.ts` — `resolveAuthMode()`, `LOCAL_AUTH_TOKEN`, `LOCAL_DEMO_USER` (see "Local mode" below)
- `auth.module.ts` — registers Passport with the `cognito-jwt` strategy (only in `cognito` mode)
- `auth.service.ts` — `syncUser()` — upserts (creates or updates) a user in the database after login
- `auth.controller.ts` — `GET /auth/me` (returns user data), `DELETE /auth/account` (deletes account)
- `strategies/cognito-jwt.strategy.ts` — verifies JWT, extracts `sub`, `email`, syncs user
- `guards/jwt-auth.guard.ts` — checks if the request has a valid JWT (or `@Public()`); in local mode checks the local token instead
- `decorators/public.decorator.ts` — `@Public()` = endpoint does not require JWT
- `decorators/current-user.decorator.ts` — `@CurrentUser()` = extracts logged-in user data from the request

**Authentication flow in code:**

```
HTTP request with Authorization: Bearer <token> header
    ↓
JwtAuthGuard.canActivate()
    ↓ (checks for @Public())
CognitoJwtStrategy (passport-jwt)
    ↓ (verifies JWT signature against Cognito JWKS)
CognitoJwtStrategy.validate(payload)
    ↓ (upserts user in database)
    ↓ (returns { sub, email, userId })
request.user = { sub, email, userId }
    ↓
@CurrentUser('userId') → extracts userId from request.user
    ↓
Controller executes logic
```

**Local mode (`AUTH_MODE=local`)** — lets you run the full stack without AWS:

- `resolveAuthMode()` reads `AUTH_MODE` (`cognito` by default, or `local`). Any other value throws, and `local` together with `NODE_ENV=production` throws `AUTH_MODE=local is not allowed when NODE_ENV=production` — the API does not start.
- `AuthModule` registers `CognitoJwtStrategy` through a factory that returns `null` in local mode, so no Cognito pool settings (`AWS_COGNITO_*`) are required.
- `JwtAuthGuard.canActivate()` still honours `@Public()`. Otherwise, in local mode it requires the header `Authorization: Bearer local-dev-token` (missing or different token → `401`, same as in production), calls `AuthService.syncUser('local-demo-user', 'demo@assetfolio.local')` and sets `request.user = { sub, email, userId }`. Everything downstream (`@CurrentUser()`, ownership checks) works unchanged.
- The guard logs a warning at startup that Cognito is bypassed.

The local token is not a secret — it is a constant shared with the client (`apps/client/src/lib/authMode.ts`). The protection is that the mode cannot be enabled in a production build.

### 5.4 Database module: PrismaModule

```typescript
@Global()       // ← Available in ALL modules without explicit import
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

`PrismaService` extends the auto-generated `PrismaClient` (from `src/generated/prisma/`). This allows services to write:

```typescript
constructor(private readonly prisma: PrismaService) {}

// Prisma provides a type-safe API:
const user = await this.prisma.user.findUnique({ where: { id } });
const portfolios = await this.prisma.portfolio.findMany({
  where: { userId },
  include: { assets: true },
});
```

**Database TLS** (`src/prisma/pool-config.ts`, `buildPoolConfig()`):

- For a non-RDS `DATABASE_URL` (e.g. local Docker) the pool gets just the connection string.
- For Amazon RDS (host matching `*.rds.amazonaws.com`) the connection is always encrypted and the server certificate is **verified** against the AWS RDS CA bundle read from `DB_SSL_CA_PATH` (default `/etc/ssl/certs/rds-global-bundle.pem`, which the API Docker image downloads at build time). libpq-style query parameters (`sslmode`, `sslrootcert`, …) are stripped from the URL so they cannot override this `ssl` object.
- If verification is on and the CA file is missing, startup fails with an error explaining where to download the bundle.
- `DB_SSL_REJECT_UNAUTHORIZED=false` is an emergency switch: TLS stays on but the certificate is not verified, and `PrismaService` logs a warning. It is not meant to stay enabled, because it allows man-in-the-middle attacks.

The same `buildPoolConfig()` is used by the seed script (`prisma/seed.ts`).

### 5.5 Cache module: RedisModule

```typescript
@Global()       // ← Available everywhere
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
```

`RedisService` connects to Redis on application startup and provides:

| Member | Description |
|--------|-------------|
| `get<T>(key)` | Retrieves a value from Redis, deserializes JSON |
| `set<T>(key, data, ttlSeconds)` | Stores a value with automatic expiration |
| `del(key)` | Deletes a key |
| `isConnected` (getter) | Whether the client is currently connected — used by `get`/`set` and by the readiness check |
| `getClient()` | Raw `ioredis` client for advanced use |

**Graceful degradation** — if Redis is unavailable:
- `get()` returns `null`
- `set()` does nothing
- The application continues working, just without caching

### 5.6 Portfolios module: PortfoliosModule

**Endpoints:**

| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/portfolios` | Create a portfolio |
| `GET` | `/portfolios` | List user's portfolios |
| `GET` | `/portfolios/:id` | Get portfolio with assets |
| `PATCH` | `/portfolios/:id` | Update a portfolio |
| `DELETE` | `/portfolios/:id` | Delete a portfolio (cascading with assets) |

**Security:** Every endpoint checks that the portfolio belongs to the logged-in user (`userId`). If not — `ForbiddenException` (403).

### 5.7 Assets module: AssetsModule

**Endpoints** (nested under portfolios):

| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/portfolios/:id/assets` | Add an asset |
| `PATCH` | `/portfolios/:id/assets/:assetId` | Edit an asset |
| `DELETE` | `/portfolios/:id/assets/:assetId` | Delete an asset |

**Special logic in `AssetsService`:**

1. **Symbol validation** — before adding an asset, checks the external API to verify the symbol exists (e.g. whether `AAPL` is a real stock)
2. **Per-type limits** — max 50 stocks, 30 crypto, 15 currencies, 4 metals per portfolio
3. **Ownership verification** — checks that the portfolio belongs to the user

### 5.8 Pricing module: PricingModule

The most interesting module — handles 4 external APIs using the **Strategy Pattern**:

```typescript
// Interface — contract for each provider
export interface PriceProvider {
  getSymbols(search?: string): Promise<SymbolInfo[]>;
  getQuote(symbol: string): Promise<QuoteResult | null>;
  getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>>;
}

// PricingService — maps asset type to provider
private readonly providers: Record<AssetType, PriceProvider> = {
  STOCK: this.finnhub,           // FinnhubProvider
  CRYPTO: this.coingecko,        // CoinGeckoProvider
  CASH: this.exchangeRate,       // ExchangeRateProvider
  METAL: this.goldapi,           // GoldApiProvider
};
```

**Endpoints:**

| Method | URL | Description |
|--------|-----|-------------|
| `GET` | `/pricing/symbols?type=STOCK&search=AAPL` | Search symbols |
| `POST` | `/pricing/quotes` | Get batch price quotes |
| `GET` | `/pricing/exchange-rate?from=EUR&to=USD` | Exchange rate |
| `GET` | `/pricing/portfolio-value/:id` | Portfolio value in USD |

**Providers:**

| Provider | API | Free tier limit | Description |
|----------|-----|-----------------|-------------|
| `FinnhubProvider` | Finnhub | 60 req/min | US stocks |
| `CoinGeckoProvider` | CoinGecko | ~30 req/min | Cryptocurrencies (top 250) |
| `ExchangeRateProvider` | open.er-api.com | 1,500 req/month | Currency rates |
| `GoldApiProvider` | goldapi.io | 100 req/month | Gold, silver, platinum, palladium |

### 5.9 Users module: UsersModule

Simple CRUD for the `User` model. Main usage is `AuthService.syncUser()` — creates or updates a user on every login.

### 5.10 Health checks: liveness and readiness

`AppController` exposes three public endpoints (`@Public()`, no token needed), documented in Swagger under the `Health` tag:

| Method | URL | Response | Purpose |
|--------|-----|----------|---------|
| `GET` | `/` | `200 { status: 'ok', timestamp }` | Kept for backward compatibility (same as liveness) |
| `GET` | `/health/live` | `200 { status: 'ok', timestamp }` | **Liveness** — the process is up and serving HTTP. Used by the API image's Docker `HEALTHCHECK` |
| `GET` | `/health/ready` | `200` or `503` with `{ status, timestamp, checks: { database, cache } }` | **Readiness** — can the API serve real traffic |

`AppService.getReadiness()` runs `SELECT 1` through Prisma. If the database does not answer, `checks.database` is `'down'`, `status` is `'error'` and the controller throws `ServiceUnavailableException` (**503**) with the report as the body. `checks.cache` reports Redis (`RedisService.isConnected`) but **never** fails readiness: Redis is only a cache and the API degrades gracefully without it (see 5.5).

Example response when everything works:

```json
{ "status": "ok", "timestamp": "2026-01-01T12:00:00.000Z", "checks": { "database": "up", "cache": "up" } }
```

---

## 6. Database — Prisma and PostgreSQL

### 6.1 Database schema

```
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│       User           │     │     Portfolio         │     │       Asset          │
├──────────────────────┤     ├──────────────────────┤     ├──────────────────────┤
│ id       (UUID, PK)  │────<│ id       (UUID, PK)  │────<│ id       (UUID, PK)  │
│ email    (String)    │     │ name     (String)    │     │ portfolioId (FK)    │
│ cognitoSub (String?) │     │ userId   (FK → User) │     │ type     (Enum)     │
│ createdAt (DateTime) │     │ createdAt (DateTime) │     │ symbol   (String)   │
│ updatedAt (DateTime) │     │ updatedAt (DateTime) │     │ amount   (Decimal)  │
└──────────────────────┘     └──────────────────────┘     │ purchaseDate (Date) │
                                                           │ description (String?)│
                                                           │ createdAt (DateTime) │
                                                           │ updatedAt (DateTime) │
                                                           └──────────────────────┘

Relations:
  User 1 ──→ N Portfolio (onDelete: Cascade)
  Portfolio 1 ──→ N Asset (onDelete: Cascade)
```

**Cascade delete** — deleting a User automatically deletes their Portfolios, and deleting a Portfolio deletes its Assets.

`Asset.amount` is `Decimal(18, 8)` and `Asset` has an index on `portfolioId`.

**Demo data** — `apps/api/prisma/seed.ts` (`pnpm --filter api db:seed`) upserts the local demo user (`cognitoSub = 'local-demo-user'`, `demo@assetfolio.local`) and creates two sample portfolios ("Long-term growth", "Emergency fund") with stocks, crypto, cash and gold — **only if that user has no portfolios yet**. It is idempotent and never overwrites data created in the UI.

**`AssetType` enum:**
```prisma
enum AssetType {
  STOCK    // Stocks
  CRYPTO   // Cryptocurrencies
  CASH     // Cash / currencies
  METAL    // Precious metals
}
```

### 6.2 How to add a new table

Let's say you want to add a `WatchlistItem` table:

**Step 1** — Edit `apps/api/prisma/schema.prisma`:

```prisma
model WatchlistItem {
  id        String    @id @default(uuid())
  userId    String
  type      AssetType
  symbol    String
  addedAt   DateTime  @default(now())

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, type, symbol])   // Uniqueness: user can't add the same symbol twice
}
```

**Step 2** — Add the relation to the `User` model:

```prisma
model User {
  // ... existing fields
  watchlistItems WatchlistItem[]
}
```

**Step 3** — Generate the Prisma client and apply changes:

```bash
cd apps/api
pnpm prisma migrate dev --name add-watchlist  # Create a SQL migration in prisma/migrations and apply it
pnpm prisma generate                          # Regenerate the TypeScript client (migrate dev usually does this too)
```

The schema is versioned with migrations (`apps/api/prisma/migrations/`); deployments and `pnpm --filter api db:setup` apply them with `prisma migrate deploy`. Commit the generated migration folder together with the schema change. `pnpm prisma db push` still works for throw-away experiments, but it does not create a migration, so the change would never reach other environments.

**Step 4** — Now you can use it in services:

```typescript
await this.prisma.watchlistItem.create({
  data: { userId, type: 'STOCK', symbol: 'AAPL' },
});

const watchlist = await this.prisma.watchlistItem.findMany({
  where: { userId },
});
```

---

## 7. Cache — Redis and the SWR strategy

### 7.1 How SWR caching works

**SWR** (Stale-While-Revalidate) — a caching strategy where stale data is returned immediately while fresh data is fetched in the background:

```
Request for AAPL price
     ↓
PricingCacheService.getOrFetch('finnhub:quote:AAPL', fetcher, ttl)
     ↓
┌─────────────────────────────────────────────────────┐
│ 1. FRESH HIT (cache OK, < soft TTL)                │
│    → Return data immediately                        │
│    → Do nothing else                                │
│                                                     │
│ 2. STALE HIT (cache old, soft < time < hard TTL)   │
│    → Return STALE data immediately (no waiting!)    │
│    → In background: fetch fresh data from API and   │
│      update cache (refreshInBackground)             │
│                                                     │
│ 3. MISS (not in cache, or > hard TTL)               │
│    → Fetch from external API                        │
│    → Store in cache                                 │
│    → Return data                                    │
└─────────────────────────────────────────────────────┘
```

**Why SWR?** — The user **never waits** for slow external APIs. They get stale (old, but recent) data immediately, while the cache refreshes in the background.

**Data structure in Redis** — data stored as a JSON "envelope":

```json
{
  "d": { "symbol": "AAPL", "price": 150.25, "currency": "USD" },
  "s": 1709400000
}
```

- `d` — data
- `s` — Unix timestamp (seconds) when the data becomes "stale" (soft TTL)
- Redis `EX` — automatically deletes the key after hard TTL

### 7.2 TTL for each API

| API | Free tier limit | Soft TTL | Hard TTL | Rationale |
|-----|-----------------|----------|----------|-----------|
| **Finnhub** (quotes) | 60 req/min | 15 min | 30 min | Stock prices change often, but 15-min delay is acceptable |
| **Finnhub** (symbols) | 60 req/min | 24 h | 48 h | Stock list rarely changes |
| **CoinGecko** (quotes) | ~30 req/min | 10 min | 20 min | Crypto — more volatile |
| **CoinGecko** (symbols) | ~30 req/min | 12 h | 24 h | Top 250 coins — stable |
| **ExchangeRate** | 1,500/month | 24 h | 48 h | Data updates once per day |
| **GoldAPI** (quotes) | 100/month | 48 h | 7 days | Most limited API — aggressive caching |

### 7.3 Rate Limiter

Finnhub does not have a batch endpoint — if you have 20 stocks, you send 20 separate requests. With a 60/min limit, this is risky.

`RateLimiter` (file `src/pricing/utils/rate-limiter.ts`) — a sliding-window rate limiter:

```
Configuration: max 50 req/min, max 5 concurrent

Request 1  → OK, slot available
Request 2  → OK, slot available
...
Request 5  → OK, max concurrent reached
Request 6  → QUEUED (waits for 1-5 to complete)
...
Request 51 → QUEUED (waits for 60s window to pass)
```

Excess requests are **not rejected** — they are queued and automatically executed when a slot opens up.

---

## 8. Frontend — detailed overview

### 8.1 Routing and page structure

Next.js 16 uses the **App Router** (folder `src/app/`). Each `page.tsx` file is a page:

| File | URL | Description |
|------|-----|-------------|
| `src/app/page.tsx` | `/` | Dashboard (main page) |
| `src/app/login/page.tsx` | `/login` | Login page (Cognito Authenticator, or "Continue as demo user" in local mode) |
| `src/app/layout.tsx` | — | Root layout (wraps all pages) |

Each page renders its own `<title>` (React 19 hoists it into `<head>`), translated via i18n — e.g. `pageTitleDashboard` = "Dashboard – AssetFolio", `pageTitleLogin` = "Sign in – AssetFolio". Each page also has exactly one `<main id="main-content" tabIndex={-1}>` landmark, the target of the skip link (see [8.11](#811-accessibility-wcag-22-aa)).

### 8.2 Layout and providers

`layout.tsx` imports `@/lib/auth-config` (Amplify setup, a no-op in local mode) and wraps all pages in a provider tree:

```
<html lang="en">
  <body>
    <StoreProvider>                   ← Redux Store
      <AuthProvider>                  ← Authentication state (Cognito or local session)
        <SettingsProvider>            ← Settings (language, theme, currency...)
          <HtmlLang />                ← Keeps <html lang> in sync with the chosen language
          <NotificationProvider>      ← Snackbar/notifications
            <AppRouterCacheProvider>  ← MUI cache for SSR
              <AppThemeProvider>      ← MUI theme (light/dark)
                <SkipLink />          ← "Skip to main content" (first focusable element)
                <AuthGuard>           ← Route protection (redirect to /login)
                  {children}          ← Page content
                </AuthGuard>
              </AppThemeProvider>
            </AppRouterCacheProvider>
          </NotificationProvider>
        </SettingsProvider>
      </AuthProvider>
    </StoreProvider>
  </body>
</html>
```

**Order matters!** — `StoreProvider` must be outside `AuthProvider` because `AuthProvider` uses `fetchAuthSession` from Amplify, which is independent of Redux.

### 8.3 Frontend authentication

**AWS Amplify configuration** (`src/lib/auth-config.ts`):

```typescript
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId,           // From .env: AWS_COGNITO_USER_POOL_ID
      userPoolClientId,     // From .env: AWS_COGNITO_CLIENT_ID
      loginWith: {
        email: true,
        oauth: { /* Google OAuth config */ },
      },
    },
  },
});
```

The real file only calls `Amplify.configure()` when `AUTH_MODE` is not `local` and the `AWS_COGNITO_*` values are present (otherwise it logs a missing-config error in the browser). The OAuth block is added only when `AWS_COGNITO_DOMAIN` is set. Amplify is configured with `{ ssr: true }`, so tokens live in cookies.

**How server-side variables reach the browser** — `next.config.ts` loads the root `.env` (or `apps/client/.env.e2e` when `E2E=true`) and maps it to `NEXT_PUBLIC_*` values that are inlined at build time: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_AWS_COGNITO_*` (from `AWS_COGNITO_*`) and `NEXT_PUBLIC_AUTH_MODE` (from `AUTH_MODE`, default `cognito`). Changing `AUTH_MODE` therefore requires restarting `next dev` / rebuilding the client.

**Local mode** (`src/lib/authMode.ts`):
- `IS_LOCAL_AUTH` — `true` when `NEXT_PUBLIC_AUTH_MODE === 'local'`
- `LOCAL_AUTH_TOKEN` — `'local-dev-token'`, must match the constant in `apps/api/src/auth/auth-mode.ts`
- `localSession` — a "signed in" flag in `localStorage` (`assetfolio_local_session`), with every access wrapped in `try/catch`

**AuthContext** (`src/contexts/AuthContext.tsx`):
- `user` — the logged-in user object (or `null`); in local mode a fixed demo user while the local session flag is set
- `isLoading` — whether session check is in progress
- `signInLocal()` — local mode only: sets the session flag and the demo user (no-op in Cognito mode)
- `signOut()` — sign out (Amplify `signOut()`, or clearing the local session flag)
- `refresh()` — refresh session

**AuthGuard** (`src/components/AuthGuard.tsx`):
- Checks if the user is logged in
- If not — redirects to `/login`
- If yes (or public page) — renders `{children}`
- Public pages: `/login`

**Login page** (`src/app/login/page.tsx`):
- Cognito mode: uses `<Authenticator>` from `@aws-amplify/ui-react`; supports Google OAuth (if `AWS_COGNITO_DOMAIN` is set)
- Local mode: renders `LocalSignIn` instead — an info alert, a **"Continue as demo user"** button that calls `signInLocal()`, and the demo e-mail
- After login, redirects to `/`

### 8.4 Redux Store and apiSlice

**Store** (`src/store/store.ts`):

```typescript
export const makeStore = () =>
  configureStore({
    reducer: {
      [apiSlice.reducerPath]: apiSlice.reducer,  // Only reducer
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(apiSlice.middleware),  // RTK Query middleware
  });
```

**apiSlice** (`src/store/apiSlice.ts`) defines ALL API endpoints:

| Hook | Type | Endpoint | Description |
|------|------|----------|-------------|
| `useGetUsersQuery` | Query | `GET /users` | List users |
| `useGetAuthMeQuery` | Query | `GET /auth/me` | Current user (`sub`, `email`, `userId`) |
| `useGetPortfoliosQuery` | Query | `GET /portfolios` | List portfolios |
| `useGetPortfolioQuery` | Query | `GET /portfolios/:id` | Portfolio details |
| `useCreatePortfolioMutation` | Mutation | `POST /portfolios` | Create portfolio |
| `useUpdatePortfolioMutation` | Mutation | `PATCH /portfolios/:id` | Edit portfolio |
| `useDeletePortfolioMutation` | Mutation | `DELETE /portfolios/:id` | Delete portfolio |
| `useAddAssetMutation` | Mutation | `POST /portfolios/:id/assets` | Add asset |
| `useUpdateAssetMutation` | Mutation | `PATCH /portfolios/:id/assets/:assetId` | Edit asset |
| `useDeleteAssetMutation` | Mutation | `DELETE /portfolios/:id/assets/:assetId` | Delete asset |
| `useDeleteAccountMutation` | Mutation | `DELETE /auth/account` | Delete account |
| `useSearchSymbolsQuery` | Query | `GET /pricing/symbols` | Search symbols |
| `useGetBatchQuotesMutation` | Mutation | `POST /pricing/quotes` | Batch prices |
| `useGetPortfolioValueQuery` | Query | `GET /pricing/portfolio-value/:id` | Portfolio value |
| `useGetExchangeRateQuery` | Query | `GET /pricing/exchange-rate` | Exchange rate |

**Automatic token injection** — `prepareHeaders` in `baseQuery`:

```typescript
baseQuery: fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  prepareHeaders: async (headers) => {
    if (IS_LOCAL_AUTH) {
      // Local mode: fixed token accepted only by an API started with AUTH_MODE=local
      headers.set('Authorization', `Bearer ${LOCAL_AUTH_TOKEN}`);
      return headers;
    }
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    } catch {}
    return headers;
  },
}),
```

### 8.5 Dashboard components

The Dashboard (`src/app/page.tsx`) renders 3 main panels (in the order set by the user):

| Panel | Component | Description |
|-------|-----------|-------------|
| `chart` | `AllocationChart` | Pie/bar chart of allocation |
| `table` | `DashboardAssetsTable` | Assets table with prices |
| `portfolios` | `PortfolioList` | List of portfolio cards |

**Key component descriptions:**

| Component | File | Description |
|-----------|------|-------------|
| `DashboardAppBar` | `DashboardAppBar.tsx` | Top navigation bar with logo, avatar, and settings button |
| `PortfolioCard` | `PortfolioCard.tsx` | Card for a single portfolio (name, asset count, buttons) |
| `PortfolioList` | `PortfolioList.tsx` | List of `PortfolioCard` + empty state |
| `PortfolioFilter` | `PortfolioFilter.tsx` | Multi-select portfolio filter |
| `CreatePortfolioDialog` | `CreatePortfolioDialog.tsx` | Dialog for creating a new portfolio |
| `ManagePortfolioDialog` | `ManagePortfolioDialog.tsx` | Dialog for managing portfolio assets |
| `AssetForm` | `AssetForm.tsx` | Form for adding/editing an asset (type, symbol, amount, date) |
| `AssetTable` | `AssetTable.tsx` | Asset table inside `ManagePortfolioDialog` |
| `AllocationChart` | `AllocationChart.tsx` | Wrapper with pie/bar toggle |
| `PieChartView` | `PieChartView.tsx` | D3 pie chart |
| `BarChartView` | `BarChartView.tsx` | D3 bar chart |
| `DashboardAssetsTable` | `DashboardAssetsTable.tsx` | Sortable table of all assets |
| `SettingsDrawer` | `SettingsDrawer.tsx` | Settings drawer (theme, language, currency, etc.) |
| `ConfirmDialog` | `ConfirmDialog.tsx` | Generic deletion confirmation dialog (`role="alertdialog"`, focus starts on Cancel) |

**Non-component modules used by the dashboard:**

| File | Contents |
|------|----------|
| `assetTypeStyles.ts` | `TYPE_COLORS`, `TYPE_GRADIENTS`, `TYPE_LABEL_KEYS`, `CURRENCY_SYMBOLS`, `ASSET_TYPES` — no d3 import |
| `chartConstants.ts` | d3 helpers: `buildTooltipHtml`, `buildMetalGradients`, `datumAriaLabel`, `isActivationKey`, tooltip positioning; re-exports `assetTypeStyles` |
| `src/lib/portfolioValuation.ts`, `src/lib/chartData.ts` | Pure valuation and chart-data logic (see 8.10) |

Stories (`*.stories.tsx`) exist next to `ConfirmDialog`, `AssetTable`, `PortfolioCard`, `PortfolioList` and the chart views (`ChartViews.stories.tsx`).

### 8.6 useDashboard hook

`useDashboard()` (`src/hooks/useDashboard.ts`) — centralizes all dashboard logic:

- Fetches the portfolio list (`useGetPortfoliosQuery`)
- Manages asset form state
- Handles creating, deleting portfolios
- Handles adding, editing, deleting assets
- Manages confirmation dialogs (`ConfirmDialog`)
- Shows success/error notifications

**Why a hook?** — Separates logic from presentation. The `page.tsx` component is clean — it handles layout only, while `useDashboard` handles state and actions.

### 8.7 Contexts (Settings, Notification, Auth)

**SettingsContext** — stores user preferences in `localStorage`:

| Setting | Type | Default | Options |
|---------|------|---------|---------|
| `language` | `Language` | `'en'` | `'en'`, `'pl'` |
| `currency` | `Currency` | `'USD'` | `'USD'`, `'EUR'`, `'PLN'` |
| `themeMode` | `ThemeMode` | `'system'` | `'system'`, `'light'`, `'dark'` |
| `dateFormat` | `DateFormat` | `'DD/MM/YYYY'` | `'DD/MM/YYYY'`, `'MM/DD/YYYY'`, `'YYYY/MM/DD'` |
| `panelOrder` | `PanelId[]` | `['chart','table','portfolios']` | Any permutation |

**NotificationContext** — displays Snackbar notifications:

```tsx
const { showNotification } = useNotification();
showNotification('Portfolio created');              // Success (default)
showNotification('Something went wrong', 'error');  // Error
```

### 8.8 Internationalization (i18n)

The translation system is simple — files `src/i18n/en.ts` and `src/i18n/pl.ts` export objects with keys:

```typescript
// en.ts
const en = {
  appName: 'AssetFolio',
  newPortfolio: 'New Portfolio',
  portfolioCreated: 'Portfolio created',
  // ...
};

// pl.ts
const pl = {
  appName: 'AssetFolio',
  newPortfolio: 'Nowy portfel',
  portfolioCreated: 'Portfel utworzony',
  // ...
};
```

**Usage:**

```tsx
const { t } = useTranslation();
<Typography>{t('newPortfolio')}</Typography>
// Displays "New Portfolio" or "Nowy portfel" depending on language
```

`useTranslation()` gets the current language from `SettingsContext`.

### 8.9 Theming

The theme itself is built by the factory `createAppTheme(mode)` in `src/theme/createAppTheme.ts` (palette, typography, shape, component overrides). Keeping it outside React lets Storybook and tests create the same theme. `AppThemeProvider` (`src/components/AppThemeProvider.tsx`) resolves the mode from settings and applies it:

- **Light mode** — light background, dark text, primary color `#000959` (dark blue)
- **Dark mode** — dark background, light text, primary color `#d4af37` (gold)
- **System** — automatically based on system preferences (`prefers-color-scheme`)

`AppThemeProvider` also injects global styles: the page background image (`light.jpg` / `dark.jpeg`) with `background-attachment: fixed`, a visible focus outline for `.chart-focusable` SVG elements, and a `prefers-reduced-motion: reduce` rule that shortens all CSS animations and transitions to `0.01ms`.

### 8.10 Pure view logic (src/lib)

Calculations that used to live inside components are in plain TypeScript modules with no React, MUI or D3 dependency, so they are unit-tested directly (`src/lib/__tests__/`):

| Module | Exports | Used by |
|--------|---------|---------|
| `portfolioValuation.ts` | `quoteKey()`, `collectQuoteRequests()` (de-duplicated quotes to fetch), `buildValuationRows()` (price converted to the display currency, value, share in portfolio and in total), `sumValues()`, `percentOf()`, `formatAmount()` | `AllocationChart`, `DashboardAssetsTable`, `chartConstants` |
| `chartData.ts` | `aggregateChartData()` — groups rows by instrument (type + symbol) so the same asset held in several portfolios becomes one slice / bar; drops rows without a positive value | `AllocationChart` |
| `escapeHtml.ts` | `escapeHtml()` — escapes `& < > " '` before user text is interpolated into HTML (D3 tooltips) | `chartConstants` |
| `motion.ts` | `prefersReducedMotion()`, `motionDuration(ms)` | D3 chart transitions |
| `a11y.ts` | `visuallyHidden` style object (content for screen readers only) | tables, chart views, `PortfolioList` |
| `authMode.ts` | `IS_LOCAL_AUTH`, `LOCAL_AUTH_TOKEN`, `localSession` | auth (see 8.3) |

### 8.11 Accessibility (WCAG 2.2 AA)

Accessibility is implemented in code and enforced by tests (axe in Jest, Cypress and Storybook — see [11](#11-testing)):

| Area | Implementation |
|------|----------------|
| Bypass blocks (2.4.1) | `SkipLink` (`src/components/a11y/SkipLink.tsx`) — first focusable element, visible on focus, jumps to `#main-content` |
| Landmarks | One `<main id="main-content">` per page; dashboard sections such as `PortfolioList` are `<section aria-labelledby=…>` |
| Language of page (3.1.1) | `HtmlLang` sets `document.documentElement.lang` whenever the language setting changes |
| Page titled (2.4.2) | Translated `<title>` per page (`pageTitleDashboard`, `pageTitleLogin`) |
| Icon buttons | Icon-only buttons carry a translated `aria-label` (e.g. settings button, "delete portfolio: <name>") |
| Charts — keyboard (2.1.1) | Slices / bars are focusable (`tabindex="0"`, `role="button"`, `aria-label`); Enter / Space act like a click; focus shows the tooltip |
| Focus visible (2.4.7) | Global outline for `.chart-focusable:focus-visible` |
| Confirmations | `ConfirmDialog` uses `role="alertdialog"` with `aria-labelledby` / `aria-describedby`, initial focus on the safe Cancel action |
| Motion (2.3.3) | `prefers-reduced-motion`: global CSS rule + `motionDuration()` for D3 transitions |
| Use of colour (1.4.1) | Asset type is always present as text (table column, chip labels like "Stocks: 3", chart `aria-label`s), not only as a colour |

---

## 9. How to add new features

### 9.1 New backend endpoint

**Example:** Let's add a `GET /portfolios/:id/summary` endpoint — returns a portfolio summary.

**Step 1** — Add a method to the service (`portfolios.service.ts`):

```typescript
async getSummary(id: string, userId: string) {
  const portfolio = await this.findOne(id, userId);
  return {
    id: portfolio.id,
    name: portfolio.name,
    assetCount: portfolio.assets.length,
    types: [...new Set(portfolio.assets.map(a => a.type))],
  };
}
```

**Step 2** — Add the endpoint in the controller (`portfolios.controller.ts`):

```typescript
@Get(':id/summary')
@ApiOperation({ summary: 'Get portfolio summary' })
getSummary(
  @Param('id') id: string,
  @CurrentUser('userId') userId: string,
) {
  return this.portfoliosService.getSummary(id, userId);
}
```

**Done!** The endpoint is automatically protected by JWT (global guard) and visible in Swagger.

### 9.2 New frontend page

**Example:** Let's add a `/analytics` page.

**Step 1** — Create the file `src/app/analytics/page.tsx`:

```tsx
'use client';

import { Container, Typography } from '@mui/material';
import { DashboardAppBar } from '@/components/dashboard';
import { MAIN_CONTENT_ID } from '@/components/a11y/SkipLink';
import { useTranslation } from '@/hooks/useTranslation';

export default function AnalyticsPage() {
  const { t } = useTranslation();

  return (
    <>
      <title>{t('pageTitleAnalytics')}</title>   {/* add the key to en.ts / pl.ts */}
      <DashboardAppBar />
      <Container component="main" id={MAIN_CONTENT_ID} tabIndex={-1} maxWidth="lg" sx={{ mt: 4, outline: 'none' }}>
        <Typography variant="h4" component="h1">{t('analytics')}</Typography>
        {/* Add charts, tables, etc. here */}
      </Container>
    </>
  );
}
```

The `<title>` and the `<main id={MAIN_CONTENT_ID}>` landmark keep the page consistent with the accessibility conventions in [8.11](#811-accessibility-wcag-22-aa) — without the landmark the skip link has no target.

**Step 2** — Next.js automatically registers the `/analytics` route (file-based routing). It is protected by `AuthGuard` automatically, because only `/login` is listed in `PUBLIC_PATHS`.

**Step 3** — Add a link in the navigation (e.g. in `DashboardAppBar.tsx`):

```tsx
import { useRouter } from 'next/navigation';

const router = useRouter();
<Button onClick={() => router.push('/analytics')}>Analytics</Button>
```

### 9.3 New React component

**Project conventions:**

1. Dashboard components → `src/components/dashboard/`
2. Generic components → `src/components/`
3. Use `'use client'` at the top (the entire app is CSR)
4. Use MUI for UI
5. Add translations to `src/i18n/en.ts` and `src/i18n/pl.ts`
6. Put pure calculations in `src/lib/` (testable without React), d3-free constants in `assetTypeStyles.ts`
7. Give icon-only buttons an `aria-label`, never convey information by colour alone, escape user text before any `.html()` call
8. Add a story (`MyComponent.stories.tsx` next to the component) — `test:storybook` then checks it with axe automatically — and/or a Jest test in a sibling `__tests__/` folder

**Example:**

```tsx
// src/components/dashboard/AssetCard.tsx
'use client';

import { Card, CardContent, Typography, Chip } from '@mui/material';
import { useTranslation } from '@/hooks/useTranslation';
import type { Asset } from '@/store/apiSlice';

interface AssetCardProps {
  asset: Asset;
  onEdit: (asset: Asset) => void;
}

export function AssetCard({ asset, onEdit }: AssetCardProps) {
  const { t } = useTranslation();

  return (
    <Card onClick={() => onEdit(asset)} sx={{ cursor: 'pointer' }}>
      <CardContent>
        <Typography variant="h6">{asset.symbol}</Typography>
        <Chip label={t(`asset${asset.type.charAt(0) + asset.type.slice(1).toLowerCase()}`)} size="small" />
        <Typography color="text.secondary">
          {t('tableAmount')}: {asset.amount}
        </Typography>
      </CardContent>
    </Card>
  );
}
```

Don't forget to add the export in `src/components/dashboard/index.ts`:

```typescript
export { AssetCard } from './AssetCard';
```

### 9.4 New database table

Detailed description in section [6.2 How to add a new table](#62-how-to-add-a-new-table). Summary of steps:

1. Edit `apps/api/prisma/schema.prisma` — add the model
2. `pnpm prisma migrate dev --name <change>` — create and apply a migration (commit `prisma/migrations/`)
3. `pnpm prisma generate` — regenerate the client (if `migrate dev` did not)
4. Create a NestJS module (module, controller, service, dto)
5. Import the module in `AppModule`

### 9.5 New pricing provider (external API)

**Example:** Let's add a provider for bonds.

**Step 1** — Add a new type in the Prisma schema:

```prisma
enum AssetType {
  STOCK
  CRYPTO
  CASH
  METAL
  BOND    // ← NEW
}
```

**Step 2** — Create the provider (`src/pricing/providers/bonds.provider.ts`):

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PriceProvider, SymbolInfo, QuoteResult } from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

@Injectable()
export class BondsProvider implements PriceProvider {
  constructor(
    private readonly cache: PricingCacheService,
    config: ConfigService,
  ) {}

  async getSymbols(search?: string): Promise<SymbolInfo[]> {
    // Implementation: fetch available bonds list
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    return this.cache.getOrFetch<QuoteResult>(
      `bonds:quote:${symbol}`,
      () => this.fetchFromApi(symbol),
      { soft: 3600, hard: 7200 },   // 1h soft, 2h hard
    );
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    // Implementation
  }

  private async fetchFromApi(symbol: string): Promise<QuoteResult | null> {
    // Implementation: call external API
  }
}
```

**Step 3** — Register in `PricingModule`:

```typescript
providers: [
  // ... existing
  BondsProvider,
],
```

**Step 4** — Add the mapping in `PricingService`:

```typescript
import { BondsProvider } from './providers/bonds.provider';

// In the constructor:
this.providers = {
  // ... existing
  [AssetType.BOND]: this.bonds,
};
```

**Step 5** — Add TTL in `PricingCacheService`:

```typescript
static readonly TTL = {
  // ... existing
  BONDS_QUOTE: { soft: 3600, hard: 7200 } as CacheTtl,
};
```

### 9.6 New RTK Query hook

**Example:** Let's add an endpoint for fetching price history.

**Step 1** — Add the endpoint in `apiSlice.ts`:

```typescript
endpoints: (builder) => ({
  // ... existing endpoints

  getPriceHistory: builder.query<
    { date: string; price: number }[],
    { type: string; symbol: string; days: number }
  >({
    query: ({ type, symbol, days }) =>
      `/pricing/history?type=${type}&symbol=${symbol}&days=${days}`,
  }),
}),
```

**Step 2** — Export the hook:

```typescript
export const {
  // ... existing
  useGetPriceHistoryQuery,
} = apiSlice;
```

**Step 3** — Use in a component:

```tsx
const { data: history, isLoading } = useGetPriceHistoryQuery({
  type: 'STOCK',
  symbol: 'AAPL',
  days: 30,
});
```

### 9.7 New translation (i18n)

**Step 1** — Add a key in `src/i18n/en.ts`:

```typescript
const en = {
  // ... existing
  analytics: 'Analytics',
  priceHistory: 'Price History',
};
```

**Step 2** — Add the translation in `src/i18n/pl.ts`:

```typescript
const pl = {
  // ... existing
  analytics: 'Analityka',
  priceHistory: 'Historia cen',
};
```

**Step 3** — Use:

```tsx
const { t } = useTranslation();
<Typography>{t('analytics')}</Typography>
```

---

## 10. Running the project

### Prerequisites

- **Node.js** 22 (the version used in CI and in the Docker images). The root `package.json` still declares `engines: >=18`, but the installed dependencies need more: Next.js 16.4 requires `>=20.9.0`, Prisma 7.10 requires `^20.19 || ^22.12 || >=24.0`.
- **pnpm** 9 (`corepack enable` or `npm install -g pnpm@9`; the repo pins `pnpm@9.0.0` in `packageManager`)
- **Docker** with Compose v2 (`docker compose`)
- **No AWS account is needed** for local development (`AUTH_MODE=local`). Cognito is only needed if you want to test the real sign-in flow (see "Running with Cognito" below).

### Quick start (local mode, no AWS)

The commands below work the same in bash and Windows PowerShell (`cp` is an alias of `Copy-Item` in PowerShell).

```bash
# 1. Clone the repository
git clone <url> assetfolio
cd assetfolio

# 2. Install dependencies
pnpm install

# 3. Create the environment file (.env.example already sets AUTH_MODE=local)
cp .env.example .env
# The example DATABASE_URL already matches POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB.
# Optionally add FINNHUB_API_KEY / COINGECKO_API_KEY / GOLDAPI_KEY for live prices.

# 4. Start PostgreSQL + Redis (waits are handled by their healthchecks)
docker compose up -d

# 5. Apply migrations, generate the Prisma client and seed the demo user + sample portfolios
pnpm --filter api db:setup

# 6. Run API + client in development mode
pnpm dev
```

Then open http://localhost:3000 and click **"Continue as demo user"**. The sample portfolios from the seed are shown on the dashboard.

`db:setup` = `prisma migrate deploy && prisma generate && pnpm db:seed`. It is safe to run again: migrations already applied are skipped and the seed does nothing when the demo user already has portfolios. The steps are also available separately: `pnpm --filter api db:migrate`, `pnpm --filter api db:seed`.

Prices come from external APIs. The app runs without any keys, but stocks need `FINNHUB_API_KEY` and metals need `GOLDAPI_KEY` to show a price; CoinGecko works without a key (slower) and the exchange-rate API needs none (see [12](#12-environment-variables)).

> `pnpm dev` runs both apps' `dev` scripts through Turborepo: `nest start --watch` for the API (reloads on file changes) and `next dev` for the client. To run them separately, use `pnpm --filter api dev` and `pnpm --filter client dev` in two terminals.

**The application will be available at:**

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/api/docs |
| Health (liveness / readiness) | http://localhost:4000/health/live, http://localhost:4000/health/ready |
| pgAdmin (`--profile tools`) | http://localhost:5050 |
| DynamoDB Admin (`--profile tools`) | http://localhost:8001 |

### Running with Cognito

1. Create a Cognito User Pool and an app client without a secret (or use the `cognito` module in `infra/terraform`).
2. In `.env` set `AUTH_MODE=cognito` and fill in `AWS_COGNITO_REGION`, `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID` (and `AWS_COGNITO_DOMAIN` for Google sign-in through the Hosted UI).
3. Restart both apps — `AUTH_MODE` is read by the API at startup and inlined into the client by `next.config.ts`.

Users signed in through Cognito are separate from the local demo user (different `cognitoSub`), so seeded demo data is not visible to them.

---

## 11. Testing

Overview of the tools: [4.14](#414-testing-tools-jest-testing-library-cypress-storybook--vitest). All suites below also run in CI (see [4.15](#415-cicd-gitlab-ci-and-security-gates)). None of them needs a running database, Redis, AWS or external price APIs.

| Suite | Command (from the repo root) |
|-------|------------------------------|
| API unit tests | `pnpm --filter api test` |
| API HTTP e2e | `pnpm --filter api test:e2e` |
| Client unit / component tests | `pnpm --filter client test` |
| Client E2E (Cypress) | `pnpm --filter client test:e2e` |
| Storybook stories + axe (Vitest browser mode) | `pnpm --filter client test:storybook` |

### Backend unit tests (Jest)

API unit tests are co-located with the code (`apps/api/src/**/*.spec.ts`).

```bash
cd apps/api

# Run all tests
pnpm test

# Run with watch mode
pnpm test:watch

# Run with coverage
pnpm test:cov

# Run a specific file
pnpm test -- rate-limiter
```

**Existing tests:**

| File | Tests |
|------|-------|
| `rate-limiter.spec.ts` | Concurrency, sliding window, error propagation |
| `redis.service.spec.ts` | Connection, get/set/del, error handling |
| `pricing-cache.service.spec.ts` | SWR logic, fresh/stale hits, misses, background refresh |
| `finnhub.provider.spec.ts` | Symbol retrieval, quote fetching, rate limiting |
| `goldapi.provider.spec.ts` | Metal quotes, missing API key, unsupported symbols |
| `app.controller.spec.ts` | Health endpoints |
| `portfolios.service.spec.ts`, `portfolios.controller.spec.ts` | CRUD, ownership verification |
| `users.service.spec.ts`, `users.controller.spec.ts` | User CRUD |
| `auth.service.spec.ts` | User sync |
| `auth-mode.spec.ts` | `AUTH_MODE` parsing, refusal of `local` in production |
| `pool-config.spec.ts` | RDS detection, CA verification, emergency switch, ssl query param stripping |

### Backend HTTP e2e (Jest + Supertest)

`apps/api/test/` boots the real `AppModule` with `configureApp()` (same helmet / CORS / validation as production) and replaces `PrismaService` and `RedisService` with in-memory mocks:

- `app.e2e-spec.ts` — health endpoints (including **503** from `/health/ready` when the DB check fails), 401 for missing / malformed tokens, security headers, CORS restricted to the configured origin, 404 for unknown routes. It forces `AUTH_MODE=cognito`, so a developer's local `.env` does not change the result.
- `local-auth.e2e-spec.ts` — `AUTH_MODE=local` with all `AWS_COGNITO_*` variables removed: requests without the local token are still rejected, the local token authenticates the demo user, and data is scoped to that user.

```bash
pnpm --filter api test:e2e
```

**How to write a test (example):**

```typescript
// src/pricing/cache/pricing-cache.service.spec.ts
describe('PricingCacheService', () => {
  let service: PricingCacheService;
  let redis: { get: jest.Mock; set: jest.Mock };

  beforeEach(() => {
    redis = { get: jest.fn(), set: jest.fn() };
    service = new PricingCacheService(redis as any);
  });

  it('should return cached data on fresh hit', async () => {
    const envelope = { d: { price: 100 }, s: Math.floor(Date.now() / 1000) + 999 };
    redis.get.mockResolvedValue(envelope);

    const result = await service.getOrFetch('key', jest.fn(), { soft: 60, hard: 120 });
    expect(result).toEqual({ price: 100 });
  });
});
```

### Frontend unit and component tests (Jest + Testing Library + jest-axe)

Configuration: `apps/client/jest.config.ts` (jsdom, `@/` alias, `d3` mapped to its UMD bundle, images / CSS mocked). Tests live in `__tests__/` folders next to the code; `src/test/render.tsx` (`renderWithProviders()` — wraps the component in `SettingsProvider` and an MUI `ThemeProvider`) and `src/test/fixtures.ts` (sample data) are shared helpers.

```bash
pnpm --filter client test        # all tests
pnpm --filter client test:cov    # with coverage
```

| Area | Files |
|------|-------|
| Pure logic | `lib/__tests__/portfolioValuation.test.ts`, `lib/__tests__/chartData.test.ts`, `dashboard/__tests__/chartConstants.test.ts` (incl. `escapeHtml` and tooltip escaping) |
| Components (with axe checks via `jest-axe`) | `ConfirmDialog.test.tsx`, `AssetTable.test.tsx`, `PortfolioCard.test.tsx` |
| Contexts / hooks | `AuthContext.local.test.tsx` (local sign-in / sign-out), `useTranslation.test.tsx` (Polish plural forms, dictionary parity) |
| Constants | `constants/__tests__/assetTypes.test.ts` |

### Frontend E2E (Cypress)

Location: `apps/client/cypress/` — specs in `e2e/` (`auth`, `dashboard`, `portfolios`, `assets`, `settings`).

- **Hermetic build** — `pnpm --filter client test:e2e` builds the client with `E2E=true` (reads the fake, committed `apps/client/.env.e2e` instead of your `.env`, outputs to `.next-e2e`), starts it on port **3100** and runs `cypress run` via `start-server-and-test`.
- **No backend** — `support/apiMock.ts` stubs every API route with `cy.intercept` backed by a **stateful in-memory store**: mutations change the store, so later GETs and RTK Query refetches see the same data a real backend would return. Routes are aliased (e.g. `cy.wait('@createPortfolio')`).
- **No Cognito** — `support/auth.ts` (`cy.login()`) writes well-formed, non-expired fake JWTs into the cookies Amplify (`ssr: true`) reads. Amplify only decodes tokens on the client and the API is stubbed, so no real sign-in is needed. The E2E build uses `AUTH_MODE=cognito`, so the real Cognito code path is exercised.
- **Accessibility** — `cy.checkPageA11y()` runs `cypress-axe` with the WCAG 2.0 / 2.1 / 2.2 A and AA tags; violations are also printed as a table in the terminal. The third-party Amplify Authenticator markup is excluded.
- **Reduced motion** — before each test, Chromium emulates `prefers-reduced-motion: reduce` (via the DevTools protocol), so axe never measures contrast in the middle of a fade and the reduced-motion path is tested.

```bash
pnpm --filter client test:e2e    # build + run headless
pnpm --filter client e2e:dev     # dev server on :3100 with the E2E config, then in another terminal:
pnpm --filter client cy:open     # interactive runner
```

### Storybook and story tests (Storybook 10 + Vitest)

- Configuration in `apps/client/.storybook/` (`@storybook/nextjs-vite`, addons `docs`, `a11y`, `vitest`); stories are `*.stories.tsx` next to the components, plus `src/stories/Introduction.mdx`.
- `preview.tsx` sets `parameters.a11y.test = 'error'`, so any axe WCAG A/AA violation fails the story.
- `pnpm --filter client test:storybook` runs `vitest run --project=storybook` (`vitest.config.ts`): every story is rendered in headless **Chromium via Playwright**, its `play` function is executed (e.g. keyboard activation of a chart element in `ChartViews.stories.tsx`) and axe checks the result. Playwright's Chromium must be installed locally (`pnpm --filter client exec playwright install chromium`); CI uses the official Playwright image.

```bash
pnpm --filter client storybook          # dev server at http://localhost:6006
pnpm --filter client build-storybook    # static build in storybook-static/ (published to GitLab Pages)
pnpm --filter client test:storybook     # stories as browser tests + axe
```

---

## 12. Environment variables

All variables are defined in the `.env` file at the **monorepo root**:

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_USER` | Yes | PostgreSQL user |
| `POSTGRES_PASSWORD` | Yes | PostgreSQL password |
| `POSTGRES_DB` | Yes | Database name |
| `DATABASE_URL` | Yes | Connection string: `postgresql://USER:PASS@localhost:5432/DB?schema=public` |
| `DB_SSL_CA_PATH` | No | CA bundle used to verify Amazon RDS certificates (default `/etc/ssl/certs/rds-global-bundle.pem`, present in the API image; set it when running locally against RDS) |
| `DB_SSL_REJECT_UNAUTHORIZED` | No | `false` = emergency switch: keep TLS to RDS but skip certificate verification (logs a warning; never leave on) |
| `API_PORT` | No | API port (default: 4000) |
| `CORS_ORIGIN` | No | Allowed origin (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | No | API URL for the frontend (default: `http://localhost:4000`) |
| `NEXT_PUBLIC_APP_URL` | No | Public URL of the client, used for OAuth redirect URLs during server rendering (default: `http://localhost:3000`) |
| `AUTH_MODE` | No | `cognito` (default) or `local`. `local` = development without AWS, one demo user; the API refuses to start with it when `NODE_ENV=production`. `.env.example` sets `local` |
| `AWS_COGNITO_REGION` | If `AUTH_MODE=cognito` | Cognito region (e.g. `eu-central-1`) |
| `AWS_COGNITO_USER_POOL_ID` | If `AUTH_MODE=cognito` | User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | If `AUTH_MODE=cognito` | App Client ID |
| `AWS_COGNITO_DOMAIN` | No | Hosted UI domain (required for Google OAuth) |
| `REDIS_HOST` | No | Redis host (default: `localhost`) |
| `REDIS_PORT` | No | Redis port (default: `6379`) |
| `FINNHUB_API_KEY` | Yes* | Finnhub API key (stocks) |
| `COINGECKO_API_KEY` | No | CoinGecko demo key (crypto; works without, but slower) |
| `GOLDAPI_KEY` | No | GoldAPI.io key (metals; without it, metals show amount without price) |
| `PGADMIN_DEFAULT_EMAIL` | No | pgAdmin login (`--profile tools` only) |
| `PGADMIN_DEFAULT_PASSWORD` | No | pgAdmin password (`--profile tools` only) |

*\* — without this key, stocks will not show prices*

`NODE_ENV` is not set in `.env`: both Docker images set `NODE_ENV=production`, and in the API image this is what makes `AUTH_MODE=local` fail at startup. The client reads the root `.env` through `next.config.ts`; the Cypress E2E build uses `apps/client/.env.e2e` instead.

---

## 13. Useful commands

### Monorepo root

```bash
pnpm dev              # Run API + Client in dev mode (Turborepo)
pnpm build            # Build everything
pnpm lint             # Run linter
pnpm check-types      # TypeScript type check (turbo run check-types)
pnpm format           # Format code (Prettier)
```

### Backend (apps/api)

```bash
pnpm dev              # NestJS with watch mode (nest start --watch)
pnpm start:dev        # Same as dev
pnpm start:debug      # Watch mode + Node inspector
pnpm build            # Build to dist/
pnpm start:prod       # Run production (from dist/)
pnpm test             # Unit tests
pnpm test:cov         # Tests with coverage
pnpm test:e2e         # HTTP e2e tests (test/*.e2e-spec.ts)

# Database
pnpm db:setup                 # migrate deploy + generate + demo seed (idempotent)
pnpm db:migrate               # Apply pending migrations (prisma migrate deploy)
pnpm db:seed                  # Seed the local demo user and sample portfolios

# Prisma
pnpm prisma generate          # Generate TypeScript client
pnpm prisma migrate dev       # Create and apply a new migration
pnpm prisma db push           # Push schema without a migration (throw-away experiments only)
pnpm prisma studio            # Open GUI for browsing the database
```

From the repo root the same scripts run with `pnpm --filter api <script>`.

### Frontend (apps/client)

```bash
pnpm dev              # Next.js dev mode
pnpm build            # Build to .next/
pnpm start            # Run production
pnpm lint             # ESLint
pnpm check-types      # tsc --noEmit
pnpm test             # Jest unit / component tests
pnpm test:cov         # Jest with coverage
pnpm test:e2e         # Cypress E2E (E2E build on :3100 + cypress run)
pnpm cy:open          # Cypress interactive runner (needs `pnpm e2e:dev` running)
pnpm storybook        # Storybook on :6006
pnpm build-storybook  # Static Storybook build
pnpm test:storybook   # Stories as browser tests + axe (Vitest + Playwright)
```

### Docker

```bash
docker compose up -d                    # Start PostgreSQL + Redis
docker compose --profile tools up -d    # + pgAdmin, DynamoDB Local, DynamoDB Admin
docker compose down                     # Stop containers
docker compose down -v                  # Stop + remove data (volumes!)
docker compose ps                       # Container status (incl. health)
docker compose logs redis               # Redis logs
docker compose logs -f postgres         # PostgreSQL logs (follow)
docker exec -it assetfolio-redis redis-cli  # Enter Redis CLI
docker exec -it assetfolio-postgres psql -U user -d dbat  # Enter PostgreSQL (values from .env.example)
```

### Health checks

```bash
curl http://localhost:4000/health/live    # 200 while the process runs
curl http://localhost:4000/health/ready   # 200, or 503 when the database is unreachable
```

In Windows PowerShell 5.1 `curl` is an alias of `Invoke-WebRequest`; use `curl.exe` (bundled with Windows 10+) or `Invoke-RestMethod http://localhost:4000/health/ready`.

### Redis CLI (useful commands inside the container)

```bash
docker exec -it assetfolio-redis redis-cli

KEYS *                    # List all keys
GET finnhub:quote:AAPL    # Read a value
TTL finnhub:quote:AAPL    # Seconds until expiration
FLUSHALL                  # Clear entire cache
INFO memory               # Memory usage
DBSIZE                    # Number of keys
```

---

> **Good luck developing Assetfolio!** If you have questions, check Swagger (`/api/docs`), the tests and Storybook stories (they're great documentation by example), or re-read this guide.
