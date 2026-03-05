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

- **Register / log in** via AWS Cognito (email + password or Google OAuth)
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

---

## 2. High-level architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│  Next.js 16 + React 19 + MUI + Redux (RTK Query)       │
│  AWS Amplify (Cognito auth)                             │
│                                                         │
│  http://localhost:3000                                  │
└────────────────┬────────────────────────────────────────┘
                 │  HTTP (REST API)
                 │  Authorization: Bearer <JWT id_token>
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
3. NestJS: `JwtAuthGuard` verifies the token against AWS Cognito (JWKS)
4. `PortfoliosController.findAll()` → `PortfoliosService.findAll()` → Prisma → PostgreSQL
5. Response returns to the frontend → Redux stores the data → React re-renders components

---

## 3. Directory structure

```
assetfolio/                        ← Monorepo root
├── apps/
│   ├── api/                       ← Backend (NestJS)
│   │   ├── prisma/
│   │   │   └── schema.prisma      ← Database table definitions
│   │   ├── src/
│   │   │   ├── main.ts            ← Entry point (bootstrap)
│   │   │   ├── app.module.ts      ← Root NestJS module
│   │   │   ├── app.controller.ts  ← Health check endpoint
│   │   │   ├── app.service.ts     ← Health check logic
│   │   │   ├── auth/              ← Authentication (Cognito JWT)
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
│   │   │   │   └── prisma.service.ts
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
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx     ← Root layout (providers)
│       │   │   ├── page.tsx       ← Dashboard (main page)
│       │   │   ├── globals.css    ← Global CSS styles
│       │   │   └── login/
│       │   │       └── page.tsx   ← Login page
│       │   ├── components/
│       │   │   ├── AppThemeProvider.tsx  ← MUI theme (light/dark)
│       │   │   ├── AuthGuard.tsx        ← Route protection
│       │   │   ├── ConfirmDialog.tsx    ← Confirmation dialog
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
│       │   │       ├── chartConstants.ts
│       │   │       └── index.ts         ← Barrel export
│       │   ├── contexts/
│       │   │   ├── AuthContext.tsx       ← Authentication state
│       │   │   ├── SettingsContext.tsx   ← User preferences
│       │   │   └── NotificationContext.tsx ← Snackbar/notifications
│       │   ├── hooks/
│       │   │   ├── useDashboard.ts      ← Dashboard logic
│       │   │   └── useTranslation.ts    ← Translation hook
│       │   ├── i18n/
│       │   │   ├── en.ts               ← English translations
│       │   │   └── pl.ts               ← Polish translations
│       │   ├── lib/
│       │   │   └── auth-config.ts      ← AWS Amplify configuration
│       │   ├── store/
│       │   │   ├── store.ts            ← Redux store
│       │   │   ├── apiSlice.ts         ← RTK Query — API endpoints
│       │   │   └── StoreProvider.tsx   ← Redux Provider
│       │   ├── assets/                 ← Images (backgrounds, vault)
│       │   └── constants/
│       │       └── assetTypes.ts       ← Asset type constants
│       ├── package.json
│       ├── next.config.ts
│       └── tsconfig.json
│
├── packages/
│   ├── eslint-config/             ← Shared ESLint configuration
│   └── typescript-config/         ← Shared tsconfigs
│
├── docker/
│   └── dynamodb/                  ← Local DynamoDB data (bind mount)
│
├── docs/
│   ├── PORADNIK.md                ← Polish version of this guide
│   └── GUIDE.md                   ← This file!
│
├── docker-compose.yml             ← Docker container definitions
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

**NestJS** is a framework for building server-side Node.js applications. Inspired by Angular, it uses:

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

**PostgreSQL** — a relational SQL database. Runs in Docker.

**Prisma** — an ORM (Object-Relational Mapping) for Node.js. Instead of writing raw SQL, you write:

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

**`PrismaService`** — wraps the Prisma client as a NestJS service:

```typescript
// src/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);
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

### 4.6 Frontend: Next.js 16 + React 19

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

**MUI** — a React component library (Google Material Design). Instead of writing HTML/CSS from scratch:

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
    baseUrl: 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      // Automatically adds JWT token to every request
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

**ValidationPipe** in `main.ts` enables validation globally:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // Strips properties not in the DTO
    forbidNonWhitelisted: true,   // Returns error if unknown property is sent
  }),
);
```

### 4.12 Security: Helmet + CORS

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

**Docker Compose** (`docker-compose.yml`) — defines and runs multiple containers at once. In the project:

| Service | Image | Port | Description |
|---------|-------|------|-------------|
| `postgres` | `postgres:16-alpine` | 5432 | Main SQL database |
| `pgadmin` | `dpage/pgadmin4` | 5050 | PostgreSQL admin panel |
| `redis` | `redis:7-alpine` | 6379 | Cache with AOF persistence |
| `dynamodb-local` | `amazon/dynamodb-local` | 8000 | NoSQL database (for future features) |
| `dynamodb-admin` | `aaronshaf/dynamodb-admin` | 8001 | DynamoDB admin panel |

```bash
# Start all containers in the background
docker-compose up -d

# Check status
docker-compose ps

# Stop
docker-compose down

# Stop and remove data (volumes)
docker-compose down -v
```

**Volumes** — persistent data storage:
- `postgres_data` — PostgreSQL data (named volume, managed by Docker)
- `redis_data` — Redis data (AOF, survives restarts)
- `./docker/dynamodb` — DynamoDB data (bind mount, on disk in the project folder)

---

## 5. Backend — detailed overview

### 5.1 Entry point: main.ts

`src/main.ts` is the startup file. It creates the NestJS application and configures:

1. **Helmet** — security headers
2. **CORS** — frontend access
3. **ValidationPipe** — global DTO validation
4. **Swagger** — API documentation at `/api/docs`
5. **Listens** on the port from `API_PORT` (default 4000)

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
- `auth.module.ts` — registers Passport with the `cognito-jwt` strategy
- `auth.service.ts` — `syncUser()` — upserts (creates or updates) a user in the database after login
- `auth.controller.ts` — `GET /auth/me` (returns user data), `DELETE /auth/account` (deletes account)
- `strategies/cognito-jwt.strategy.ts` — verifies JWT, extracts `sub`, `email`, syncs user
- `guards/jwt-auth.guard.ts` — checks if the request has a valid JWT (or `@Public()`)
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

### 5.5 Cache module: RedisModule

```typescript
@Global()       // ← Available everywhere
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
```

`RedisService` connects to Redis on application startup and provides 3 methods:

| Method | Description |
|--------|-------------|
| `get<T>(key)` | Retrieves a value from Redis, deserializes JSON |
| `set<T>(key, data, ttlSeconds)` | Stores a value with automatic expiration |
| `del(key)` | Deletes a key |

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
pnpm prisma generate    # Generate new TypeScript client
pnpm prisma db push     # Apply changes to the database (dev)
# OR
pnpm prisma migrate dev --name add-watchlist  # Create a SQL migration (production-ready)
```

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
| `src/app/login/page.tsx` | `/login` | Login page (Cognito Authenticator) |
| `src/app/layout.tsx` | — | Root layout (wraps all pages) |

### 8.2 Layout and providers

`layout.tsx` wraps all pages in a provider tree:

```
<html>
  <body>
    <StoreProvider>                   ← Redux Store
      <AuthProvider>                  ← Authentication state (Cognito)
        <SettingsProvider>            ← Settings (language, theme, currency...)
          <NotificationProvider>      ← Snackbar/notifications
            <AppRouterCacheProvider>  ← MUI cache for SSR
              <AppThemeProvider>      ← MUI theme (light/dark)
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

**AuthContext** (`src/contexts/AuthContext.tsx`):
- `user` — the logged-in user object (or `null`)
- `isLoading` — whether session check is in progress
- `signOut()` — sign out
- `refresh()` — refresh session

**AuthGuard** (`src/components/AuthGuard.tsx`):
- Checks if the user is logged in
- If not — redirects to `/login`
- If yes (or public page) — renders `{children}`
- Public pages: `/login`

**Login page** (`src/app/login/page.tsx`):
- Uses `<Authenticator>` from `@aws-amplify/ui-react`
- After login, redirects to `/`
- Supports Google OAuth (if `AWS_COGNITO_DOMAIN` is set)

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

**Automatic JWT injection** — `prepareHeaders` in `baseQuery`:

```typescript
baseQuery: fetchBaseQuery({
  baseUrl: 'http://localhost:4000',
  prepareHeaders: async (headers) => {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();
    if (token) headers.set('Authorization', `Bearer ${token}`);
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
| `ConfirmDialog` | `ConfirmDialog.tsx` | Generic deletion confirmation dialog |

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

`AppThemeProvider` (`src/components/AppThemeProvider.tsx`) creates the MUI theme based on settings:

- **Light mode** — light background, dark text, primary color `#000959` (dark blue)
- **Dark mode** — dark background, light text, primary color `#d4af37` (gold)
- **System** — automatically based on system preferences

The page background is an image (`light.jpg` / `dark.jpeg`) with `background-attachment: fixed`.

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
import { useTranslation } from '@/hooks/useTranslation';

export default function AnalyticsPage() {
  const { t } = useTranslation();

  return (
    <>
      <DashboardAppBar />
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Typography variant="h4">Analytics</Typography>
        {/* Add charts, tables, etc. here */}
      </Container>
    </>
  );
}
```

**Step 2** — Next.js automatically registers the `/analytics` route (file-based routing).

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
2. `pnpm prisma generate` — generate the client
3. `pnpm prisma db push` — apply to the database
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

- **Node.js** >= 18
- **pnpm** 9 (`npm install -g pnpm`)
- **Docker** and **Docker Compose**
- An AWS account with a Cognito User Pool (or existing values in `.env`)

### Step by step

```bash
# 1. Clone the repository
git clone <url> assetfolio
cd assetfolio

# 2. Install dependencies
pnpm install

# 3. Copy and fill in environment variables
cp .env.example .env
# Edit .env — fill in Cognito, API keys, DATABASE_URL

# 4. Start Docker containers (PostgreSQL, Redis, DynamoDB)
docker-compose up -d

# 5. Initialize the database
cd apps/api
pnpm prisma generate
pnpm prisma db push
cd ../..

# 6. Run in development mode
pnpm dev
```

**The application will be available at:**

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/api/docs |
| pgAdmin | http://localhost:5050 |
| DynamoDB Admin | http://localhost:8001 |

---

## 11. Testing

Tests are co-located with the files they test (convention `*.spec.ts` / `*.test.tsx`).

### Backend (Jest)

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
| `app.controller.spec.ts` | Health check endpoint |
| `portfolios.service.spec.ts` | CRUD, ownership verification |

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

### Frontend (Jest + Testing Library)

```bash
cd apps/client
pnpm test
```

---

## 12. Environment variables

All variables are defined in the `.env` file at the **monorepo root**:

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_USER` | Yes | PostgreSQL user |
| `POSTGRES_PASSWORD` | Yes | PostgreSQL password |
| `POSTGRES_DB` | Yes | Database name |
| `DATABASE_URL` | Yes | Connection string: `postgresql://USER:PASS@localhost:5432/DB` |
| `API_PORT` | No | API port (default: 4000) |
| `CORS_ORIGIN` | No | Allowed origin (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | No | API URL for the frontend (default: `http://localhost:4000`) |
| `AWS_COGNITO_REGION` | Yes | Cognito region (e.g. `eu-north-1`) |
| `AWS_COGNITO_USER_POOL_ID` | Yes | User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | Yes | App Client ID |
| `AWS_COGNITO_DOMAIN` | No | Hosted UI domain (required for Google OAuth) |
| `REDIS_HOST` | No | Redis host (default: `localhost`) |
| `REDIS_PORT` | No | Redis port (default: `6379`) |
| `FINNHUB_API_KEY` | Yes* | Finnhub API key (stocks) |
| `COINGECKO_API_KEY` | No | CoinGecko demo key (crypto; works without, but slower) |
| `GOLDAPI_KEY` | No | GoldAPI.io key (metals; without it, metals show amount without price) |
| `PGADMIN_DEFAULT_EMAIL` | No | pgAdmin login |
| `PGADMIN_DEFAULT_PASSWORD` | No | pgAdmin password |

*\* — without this key, stocks will not show prices*

---

## 13. Useful commands

### Monorepo root

```bash
pnpm dev              # Run API + Client in dev mode
pnpm build            # Build everything
pnpm lint             # Run linter
pnpm format           # Format code (Prettier)
```

### Backend (apps/api)

```bash
pnpm dev              # NestJS dev mode
pnpm build            # Build to dist/
pnpm start:prod       # Run production (from dist/)
pnpm test             # Unit tests
pnpm test:cov         # Tests with coverage
pnpm test:e2e         # End-to-end tests

# Prisma
pnpm prisma generate          # Generate TypeScript client
pnpm prisma db push           # Apply schema to database (dev)
pnpm prisma migrate dev       # Create and apply migration (production-ready)
pnpm prisma studio            # Open GUI for browsing the database
```

### Frontend (apps/client)

```bash
pnpm dev              # Next.js dev mode
pnpm build            # Build to .next/
pnpm start            # Run production
pnpm lint             # ESLint
pnpm test             # Tests
```

### Docker

```bash
docker-compose up -d              # Start all containers
docker-compose down               # Stop containers
docker-compose down -v            # Stop + remove data (volumes!)
docker-compose ps                 # Container status
docker-compose logs redis         # Redis logs
docker-compose logs -f postgres   # PostgreSQL logs (follow)
docker exec -it assetfolio-redis redis-cli  # Enter Redis CLI
docker exec -it assetfolio-postgres psql -U user -d dbat  # Enter PostgreSQL
```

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

> **Good luck developing Assetfolio!** If you have questions, check Swagger (`/api/docs`), unit tests (they're great documentation by example), or re-read this guide.
