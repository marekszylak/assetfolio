# Assetfolio — Kompletny Poradnik dla Developera

> Ten dokument jest szczegółowym przewodnikiem po projekcie **Assetfolio** — aplikacji do zarządzania portfelami inwestycyjnymi.

---

## Spis treści

1. [Co robi ta aplikacja?](#1-co-robi-ta-aplikacja)
2. [Architektura wysokopoziomowa](#2-architektura-wysokopoziomowa)
3. [Struktura katalogów](#3-struktura-katalogów)
4. [Technologie i biblioteki — szczegółowy opis](#4-technologie-i-biblioteki--szczegółowy-opis)
   - 4.1 [Monorepo: Turborepo + pnpm](#41-monorepo-turborepo--pnpm)
   - 4.2 [Backend: NestJS](#42-backend-nestjs)
   - 4.3 [Baza danych: Prisma + PostgreSQL](#43-baza-danych-prisma--postgresql)
   - 4.4 [Cache: Redis + ioredis](#44-cache-redis--ioredis)
   - 4.5 [Autentykacja: AWS Cognito + Passport JWT](#45-autentykacja-aws-cognito--passport-jwt)
   - 4.6 [Frontend: Next.js 16 + React 19](#46-frontend-nextjs-16--react-19)
   - 4.7 [UI: Material UI (MUI)](#47-ui-material-ui-mui)
   - 4.8 [State management: Redux Toolkit + RTK Query](#48-state-management-redux-toolkit--rtk-query)
   - 4.9 [Wykresy: D3.js](#49-wykresy-d3js)
   - 4.10 [Dokumentacja API: Swagger](#410-dokumentacja-api-swagger)
   - 4.11 [Walidacja: class-validator + class-transformer](#411-walidacja-class-validator--class-transformer)
   - 4.12 [Bezpieczeństwo: Helmet + CORS](#412-bezpieczeństwo-helmet--cors)
   - 4.13 [Docker i Docker Compose](#413-docker-i-docker-compose)
5. [Backend — szczegółowy opis](#5-backend--szczegółowy-opis)
   - 5.1 [Punkt wejścia: main.ts](#51-punkt-wejścia-maints)
   - 5.2 [Moduł główny: AppModule](#52-moduł-główny-appmodule)
   - 5.3 [Moduł autentykacji: AuthModule](#53-moduł-autentykacji-authmodule)
   - 5.4 [Moduł bazy danych: PrismaModule](#54-moduł-bazy-danych-prismamodule)
   - 5.5 [Moduł cache: RedisModule](#55-moduł-cache-redismodule)
   - 5.6 [Moduł portfeli: PortfoliosModule](#56-moduł-portfeli-portfoliosmodule)
   - 5.7 [Moduł aktywów: AssetsModule](#57-moduł-aktywów-assetsmodule)
   - 5.8 [Moduł cenowy: PricingModule](#58-moduł-cenowy-pricingmodule)
   - 5.9 [Moduł użytkowników: UsersModule](#59-moduł-użytkowników-usersmodule)
6. [Baza danych — Prisma i PostgreSQL](#6-baza-danych--prisma-i-postgresql)
   - 6.1 [Schemat bazy danych](#61-schemat-bazy-danych)
   - 6.2 [Jak dodać nową tabelę](#62-jak-dodać-nową-tabelę)
7. [Cache — Redis i strategia SWR](#7-cache--redis-i-strategia-swr)
   - 7.1 [Jak działa cache z SWR](#71-jak-działa-cache-z-swr)
   - 7.2 [TTL dla każdego API](#72-ttl-dla-każdego-api)
   - 7.3 [Rate Limiter](#73-rate-limiter)
8. [Frontend — szczegółowy opis](#8-frontend--szczegółowy-opis)
   - 8.1 [Routing i struktura stron](#81-routing-i-struktura-stron)
   - 8.2 [Layout i providery](#82-layout-i-providery)
   - 8.3 [Autentykacja po stronie frontu](#83-autentykacja-po-stronie-frontu)
   - 8.4 [Redux Store i apiSlice](#84-redux-store-i-apislice)
   - 8.5 [Komponenty dashboardu](#85-komponenty-dashboardu)
   - 8.6 [Hook useDashboard](#86-hook-usedashboard)
   - 8.7 [Konteksty (Settings, Notification, Auth)](#87-konteksty-settings-notification-auth)
   - 8.8 [Internacjonalizacja (i18n)](#88-internacjonalizacja-i18n)
   - 8.9 [Motywy (theming)](#89-motywy-theming)
9. [Jak dodawać nowe funkcjonalności](#9-jak-dodawać-nowe-funkcjonalności)
   - 9.1 [Nowy endpoint w backendzie](#91-nowy-endpoint-w-backendzie)
   - 9.2 [Nowa podstrona na frontendzie](#92-nowa-podstrona-na-frontendzie)
   - 9.3 [Nowy komponent React](#93-nowy-komponent-react)
   - 9.4 [Nowa tabela w bazie danych](#94-nowa-tabela-w-bazie-danych)
   - 9.5 [Nowy provider cenowy (zewnętrzne API)](#95-nowy-provider-cenowy-zewnętrzne-api)
   - 9.6 [Nowy hook RTK Query](#96-nowy-hook-rtk-query)
   - 9.7 [Nowe tłumaczenie (i18n)](#97-nowe-tłumaczenie-i18n)
10. [Uruchamianie projektu](#10-uruchamianie-projektu)
11. [Testy](#11-testy)
12. [Zmienne środowiskowe](#12-zmienne-środowiskowe)
13. [Przydatne komendy](#13-przydatne-komendy)

---

## 1. Co robi ta aplikacja?

**Assetfolio** to aplikacja webowa do zarządzania portfelami inwestycyjnymi. Użytkownik może:

- **Zarejestrować się / zalogować** przez AWS Cognito (email + hasło lub Google OAuth)
- **Tworzyć portfele** (np. "Oszczędności", "Konto IKE", "Ryzykowne")
- **Dodawać aktywa** do portfeli — 4 typy:
  - **STOCK** — akcje (dane z Finnhub)
  - **CRYPTO** — kryptowaluty (dane z CoinGecko)
  - **CASH** — waluty/gotówka (dane z Open ExchangeRate API)
  - **METAL** — metale szlachetne: złoto, srebro, platyna, pallad (dane z GoldAPI.io)
- **Widzieć ceny na żywo** — pobierane z zewnętrznych API i cache'owane w Redis
- **Widzieć alokację portfela** na wykresach kołowych i słupkowych (D3.js)
- **Edytować i usuwać** portfele i aktywa
- **Zmieniać ustawienia** — motyw (jasny/ciemny/systemowy), język (PL/EN), walutę wyświetlania, format daty, kolejność paneli

---

## 2. Architektura wysokopoziomowa

```
┌─────────────────────────────────────────────────────────┐
│                      Przeglądarka                       │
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
     │PostgreSQL│ │  Redis  │ │    Zewnętrzne API        │
     │  :5432   │ │  :6379  │ │  Finnhub, CoinGecko,    │
     │          │ │         │ │  ExchangeRate, GoldAPI   │
     └──────────┘ └─────────┘ └─────────────────────────┘
```

**Przepływ żądania** (przykład: użytkownik otwiera dashboard):

1. Przeglądarka → Next.js renderuje stronę → React wywołuje `useGetPortfoliosQuery()`
2. RTK Query wysyła `GET /portfolios` z tokenem JWT w nagłówku
3. NestJS: `JwtAuthGuard` sprawdza token w AWS Cognito (JWKS)
4. `PortfoliosController.findAll()` → `PortfoliosService.findAll()` → Prisma → PostgreSQL
5. Odpowiedź wraca do frontendu → Redux zapisuje dane → React re-renderuje komponenty

---

## 3. Struktura katalogów

```
assetfolio/                        ← Root monorepo
├── apps/
│   ├── api/                       ← Backend (NestJS)
│   │   ├── prisma/
│   │   │   └── schema.prisma      ← Definicja tabel bazy danych
│   │   ├── src/
│   │   │   ├── main.ts            ← Punkt wejścia (bootstrap)
│   │   │   ├── app.module.ts      ← Główny moduł NestJS
│   │   │   ├── app.controller.ts  ← Health check endpoint
│   │   │   ├── app.service.ts     ← Logika health check
│   │   │   ├── auth/              ← Autentykacja (Cognito JWT)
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
│   │   │   ├── prisma/            ← Moduł bazy danych
│   │   │   │   ├── prisma.module.ts
│   │   │   │   └── prisma.service.ts
│   │   │   ├── redis/             ← Moduł cache Redis
│   │   │   │   ├── redis.module.ts
│   │   │   │   └── redis.service.ts
│   │   │   ├── portfolios/        ← CRUD portfeli
│   │   │   │   ├── portfolios.module.ts
│   │   │   │   ├── portfolios.controller.ts
│   │   │   │   ├── portfolios.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-portfolio.dto.ts
│   │   │   │       └── update-portfolio.dto.ts
│   │   │   ├── assets/            ← CRUD aktywów
│   │   │   │   ├── assets.module.ts
│   │   │   │   ├── assets.controller.ts
│   │   │   │   ├── assets.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-asset.dto.ts
│   │   │   │       └── update-asset.dto.ts
│   │   │   ├── users/             ← Zarządzanie użytkownikami
│   │   │   │   ├── users.module.ts
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-user.dto.ts
│   │   │   │       └── update-user.dto.ts
│   │   │   ├── pricing/           ← Pobieranie cen z zewnętrznych API
│   │   │   │   ├── pricing.module.ts
│   │   │   │   ├── pricing.controller.ts
│   │   │   │   ├── pricing.service.ts
│   │   │   │   ├── interfaces/
│   │   │   │   │   └── price-provider.interface.ts
│   │   │   │   ├── providers/
│   │   │   │   │   ├── finnhub.provider.ts       ← Akcje
│   │   │   │   │   ├── coingecko.provider.ts     ← Kryptowaluty
│   │   │   │   │   ├── exchange-rate.provider.ts ← Waluty (forex)
│   │   │   │   │   └── goldapi.provider.ts       ← Metale szlachetne
│   │   │   │   ├── cache/
│   │   │   │   │   └── pricing-cache.service.ts  ← SWR cache logic
│   │   │   │   ├── utils/
│   │   │   │   │   └── rate-limiter.ts           ← Ogranicznik zapytań
│   │   │   │   └── dto/
│   │   │   │       └── batch-quote.dto.ts
│   │   │   └── generated/prisma/  ← Auto-generowany klient Prisma (nie edytuj!)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── nest-cli.json
│   │
│   └── client/                    ← Frontend (Next.js)
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx     ← Root layout (providery)
│       │   │   ├── page.tsx       ← Dashboard (strona główna)
│       │   │   ├── globals.css    ← Globalne style CSS
│       │   │   └── login/
│       │   │       └── page.tsx   ← Strona logowania
│       │   ├── components/
│       │   │   ├── AppThemeProvider.tsx  ← Motyw MUI (light/dark)
│       │   │   ├── AuthGuard.tsx        ← Ochrona tras
│       │   │   ├── ConfirmDialog.tsx    ← Dialog potwierdzenia
│       │   │   └── dashboard/           ← Komponenty dashboardu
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
│       │   │   ├── AuthContext.tsx       ← Stan autentykacji
│       │   │   ├── SettingsContext.tsx   ← Ustawienia użytkownika
│       │   │   └── NotificationContext.tsx ← Snackbar/notyfikacje
│       │   ├── hooks/
│       │   │   ├── useDashboard.ts      ← Logika dashboardu
│       │   │   └── useTranslation.ts    ← Hook tłumaczeń
│       │   ├── i18n/
│       │   │   ├── en.ts               ← Tłumaczenia angielskie
│       │   │   └── pl.ts               ← Tłumaczenia polskie
│       │   ├── lib/
│       │   │   └── auth-config.ts      ← Konfiguracja AWS Amplify
│       │   ├── store/
│       │   │   ├── store.ts            ← Redux store
│       │   │   ├── apiSlice.ts         ← RTK Query — endpointy API
│       │   │   └── StoreProvider.tsx   ← Provider Redux
│       │   ├── assets/                 ← Obrazki (tła, vault)
│       │   └── constants/
│       │       └── assetTypes.ts       ← Stałe typów aktywów
│       ├── package.json
│       ├── next.config.ts
│       └── tsconfig.json
│
├── packages/
│   ├── eslint-config/             ← Współdzielona konfiguracja ESLint
│   └── typescript-config/         ← Współdzielone tsconfig'i
│
├── docker/
│   └── dynamodb/                  ← Dane lokalne DynamoDB (bind mount)
│
├── docs/
│   ├── PORADNIK.md                ← Ten plik!
│   └── GUIDE.md                   ← English version
│
├── docker-compose.yml             ← Definicja kontenerów Docker
├── turbo.json                     ← Konfiguracja Turborepo
├── pnpm-workspace.yaml            ← Definicja workspace'ów pnpm
├── package.json                   ← Root package.json (skrypty monorepo)
├── .env.example                   ← Przykładowe zmienne środowiskowe
└── .gitignore
```

---

## 4. Technologie i biblioteki — szczegółowy opis

### 4.1 Monorepo: Turborepo + pnpm

**Co to jest monorepo?** — Jedno repozytorium Git zawierające wiele powiązanych projektów (tu: `apps/api`, `apps/client`, `packages/*`). Zamiast mieć osobne repozytoria dla backendu i frontu, mamy wszystko w jednym miejscu.

**Turborepo** (`turbo.json`) — narzędzie do zarządzania monorepo. Jego główne zadania:
- Uruchamia skrypty we wszystkich pakietach jednocześnie (`pnpm dev` uruchamia API i Client równolegle)
- Cache'uje wyniki buildów (jeśli nic się nie zmieniło, nie buduje ponownie)
- Respektuje zależności między pakietami (`dependsOn: ["^build"]` = najpierw zbuduj zależności)

**pnpm** — menedżer pakietów (jak npm, ale szybszy i oszczędniejszy na dysku). Plik `pnpm-workspace.yaml` mówi pnpm, że `apps/*` i `packages/*` to workspace'y:

```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

**Jak to działa w praktyce:**
```bash
# Z roota — uruchamia dev we WSZYSTKICH app'ach równolegle
pnpm dev

# Tylko w jednej app'ce
cd apps/api && pnpm dev

# Instalacja zależności w konkretnym workspace
pnpm --filter api add ioredis
```

### 4.2 Backend: NestJS

**NestJS** to framework do budowania serwerowych aplikacji Node.js. Inspirowany Angular'em, używa:

- **Modułów** (`@Module`) — grupują powiązany kod (kontrolery, serwisy)
- **Kontrolerów** (`@Controller`) — obsługują żądania HTTP (endpointy)
- **Serwisów** (`@Injectable`) — logika biznesowa
- **Dependency Injection (DI)** — NestJS automatycznie tworzy instancje klas i "wstrzykuje" je tam, gdzie są potrzebne

**Przykład z projektu** — `PortfoliosController` (obsługuje żądania HTTP):

```typescript
// src/portfolios/portfolios.controller.ts
@Controller('portfolios')              // Bazowy URL: /portfolios
export class PortfoliosController {
  constructor(
    private readonly portfoliosService: PortfoliosService,  // ← DI: NestJS sam tworzy instancję
  ) {}

  @Post()                              // POST /portfolios
  create(
    @CurrentUser('userId') userId: string,   // ← Dekorator: wyciąga userId z JWT
    @Body() dto: CreatePortfolioDto,         // ← Dekorator: parsuje body żądania
  ) {
    return this.portfoliosService.create(userId, dto);  // ← Deleguje do serwisu
  }

  @Get()                               // GET /portfolios
  findAll(@CurrentUser('userId') userId: string) {
    return this.portfoliosService.findAll(userId);
  }
}
```

**`PortfoliosService`** (logika biznesowa):

```typescript
// src/portfolios/portfolios.service.ts
@Injectable()
export class PortfoliosService {
  constructor(private readonly prisma: PrismaService) {}  // ← DI: dostaje klienta bazy danych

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

**`PortfoliosModule`** (rejestruje kontroler i serwis):

```typescript
// src/portfolios/portfolios.module.ts
@Module({
  controllers: [PortfoliosController],   // ← Kontrolery obsługujące HTTP
  providers: [PortfoliosService],        // ← Serwisy (logika)
  exports: [PortfoliosService],          // ← Udostępnia serwis innym modułom
})
export class PortfoliosModule {}
```

### 4.3 Baza danych: Prisma + PostgreSQL

**PostgreSQL** — relacyjna baza danych SQL. Uruchamiana w Dockerze.

**Prisma** — ORM (Object-Relational Mapping) dla Node.js. Zamiast pisać surowe SQL, piszesz:

```typescript
// Zamiast: SELECT * FROM "Portfolio" WHERE "userId" = '...'
const portfolios = await prisma.portfolio.findMany({
  where: { userId: '...' },
  include: { assets: true },  // JOIN z tabelą Asset
});
```

**Prisma Schema** (`apps/api/prisma/schema.prisma`) — definicja tabel:

```prisma
model User {
  id         String     @id @default(uuid())    // Kolumna id, typ UUID, auto-generowane
  email      String     @unique                 // Kolumna email, musi być unikalna
  cognitoSub String?    @unique                 // Opcjonalna (?) — Cognito User ID
  createdAt  DateTime   @default(now())         // Auto: data utworzenia
  updatedAt  DateTime   @updatedAt              // Auto: data ostatniej edycji

  portfolios Portfolio[]                         // Relacja 1:N (User ma wiele Portfolio)
}

model Portfolio {
  id        String   @id @default(uuid())
  name      String
  userId    String                              // Foreign key do User
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  assets Asset[]                                // Relacja 1:N
}
```

**`PrismaService`** — opakowuje klienta Prisma w serwis NestJS:

```typescript
// src/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);
    super({ adapter });         // ← Używa driver'a pg przez adapter
  }

  async onModuleInit() {
    await this.$connect();      // ← Łączy się przy starcie aplikacji
  }

  async onModuleDestroy() {
    await this.$disconnect();   // ← Rozłącza się przy zamykaniu
  }
}
```

### 4.4 Cache: Redis + ioredis

**Redis** — baza danych in-memory (w pamięci RAM), idealna do cache'owania. Działa jako key-value store: `klucz → wartość`. Dane trzymane w RAM-ie = błyskawiczne odczyty.

**ioredis** — klient Redis dla Node.js (biblioteka do łączenia się z Redis z poziomu kodu).

**Dlaczego Redis a nie zwykła zmienna w kodzie?**
- Dane przetrwają restart aplikacji (konfiguracja AOF w Docker)
- Dane są współdzielone między instancjami (ważne przy skalowaniu)
- Redis automatycznie usuwa stare dane (TTL = Time To Live)

**Przykład użycia w projekcie:**

```typescript
// RedisService daje proste metody get/set/del
await redis.set('finnhub:quote:AAPL', { price: 150.25 }, 1800);  // Cache na 30 min
const cached = await redis.get('finnhub:quote:AAPL');              // Odczyt
await redis.del('finnhub:quote:AAPL');                             // Usunięcie
```

### 4.5 Autentykacja: AWS Cognito + Passport JWT

**AWS Cognito** — usługa Amazon do zarządzania użytkownikami. Obsługuje:
- Rejestrację (email + hasło)
- Logowanie (+ Google OAuth)
- Tokeny JWT (JSON Web Token) — po zalogowaniu Cognito wydaje token

**Jak działa flow autentykacji:**

```
1. Użytkownik loguje się na frontendzie (AWS Amplify Authenticator)
2. Cognito zwraca ID Token (JWT)
3. Frontend wysyła JWT w nagłówku: Authorization: Bearer <token>
4. Backend: passport-jwt weryfikuje token w Cognito JWKS
5. CognitoJwtStrategy.validate() wyciąga dane z tokena i sync'uje usera w DB
6. JwtAuthGuard przepuszcza żądanie (lub zwraca 401)
```

**Passport** — biblioteka do autentykacji w Node.js. W naszym projekcie:

- `passport-jwt` — strategia sprawdzająca tokeny JWT
- `jwks-rsa` — pobiera klucze publiczne z Cognito do weryfikacji podpisów JWT

**Ważne pliki:**
- `cognito-jwt.strategy.ts` — jak weryfikować token
- `jwt-auth.guard.ts` — guard globalny (każdy endpoint wymaga JWT, chyba że ma `@Public()`)
- `current-user.decorator.ts` — dekorator `@CurrentUser()` wyciągający dane zalogowanego usera

### 4.6 Frontend: Next.js 16 + React 19

**React** — biblioteka do budowania interfejsów użytkownika z komponentów.

**Next.js** — framework nad React'em, dodaje:
- **Routing oparty na plikach** — plik `app/login/page.tsx` = strona `/login`
- **Server-Side Rendering (SSR)** — renderowanie na serwerze (choć tu używamy `'use client'` wszędzie)
- **Optymalizacje** — automatyczne code splitting, image optimization

**Przykład routingu:**
```
src/app/page.tsx         →  http://localhost:3000/        (Dashboard)
src/app/login/page.tsx   →  http://localhost:3000/login   (Logowanie)
src/app/layout.tsx       →  Layout opakowujący wszystkie strony
```

### 4.7 UI: Material UI (MUI)

**MUI** — biblioteka komponentów React (Google Material Design). Zamiast pisać HTML/CSS od zera:

```tsx
// Zamiast <button class="btn btn-primary">...
<Button variant="contained" color="primary" startIcon={<AddIcon />}>
  Nowy portfel
</Button>

// Zamiast <div class="card shadow">...
<Card>
  <CardContent>
    <Typography variant="h5">Tytuł</Typography>
  </CardContent>
</Card>

// Dialog (modal)
<Dialog open={isOpen} onClose={handleClose}>
  <DialogTitle>Tytuł</DialogTitle>
  <DialogContent>Treść</DialogContent>
</Dialog>
```

**Używane komponenty MUI w projekcie:** `Button`, `Card`, `Dialog`, `AppBar`, `Container`, `Box`, `Typography`, `TextField`, `Autocomplete`, `Table`, `ToggleButton`, `Drawer`, `CircularProgress`, `Fade`, `Snackbar`, `Alert`, `Menu`, `Tooltip`, `Chip`, `Paper`, `Stack`, `Divider`.

### 4.8 State management: Redux Toolkit + RTK Query

**Redux Toolkit** — zarządzanie stanem aplikacji. **RTK Query** — narzędzie do pobierania danych z API (eliminuje potrzebę ręcznego `fetch`, `useEffect`, stanu loading/error).

**Jak działa RTK Query w projekcie:**

```typescript
// store/apiSlice.ts — definiujesz endpointy
export const apiSlice = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      // Automatycznie dodaje token JWT do każdego żądania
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
      invalidatesTags: ['Portfolios'],   // ← Po tworzeniu: odśwież listę
    }),
    // ... więcej endpointów
  }),
});

// Auto-generowane hooki:
export const {
  useGetPortfoliosQuery,         // GET /portfolios
  useCreatePortfolioMutation,    // POST /portfolios
  // ...
} = apiSlice;
```

**Użycie w komponencie:**

```tsx
function Dashboard() {
  // RTK Query sam zarządza: loading, error, cache, refetch
  const { data: portfolios, isLoading, error } = useGetPortfoliosQuery();

  const [createPortfolio] = useCreatePortfolioMutation();

  const handleCreate = async () => {
    await createPortfolio({ name: 'Mój portfel' }).unwrap();
    // RTK Query automatycznie odświeży listę (invalidatesTags)
  };

  if (isLoading) return <CircularProgress />;
  return <div>{portfolios?.map(p => <div key={p.id}>{p.name}</div>)}</div>;
}
```

**Optimistic updates** — w `apiSlice.ts` niektóre mutacje (np. `deletePortfolio`) natychmiast aktualizują Redux store jeszcze **zanim** serwer odpowie. Jeśli serwer zwróci błąd — zmiana jest cofana (`patch.undo()`):

```typescript
deletePortfolio: builder.mutation<void, string>({
  query: (id) => ({ url: `/portfolios/${id}`, method: 'DELETE' }),
  async onQueryStarted(id, { dispatch, queryFulfilled }) {
    // Natychmiast usuń z listy w UI
    const patch = dispatch(
      apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
        const idx = draft.findIndex((p) => p.id === id);
        if (idx !== -1) draft.splice(idx, 1);
      }),
    );
    try {
      await queryFulfilled;  // Czekaj na odpowiedź serwera
    } catch {
      patch.undo();          // Cofnij jeśli błąd
    }
  },
}),
```

### 4.9 Wykresy: D3.js

**D3.js** — biblioteka do wizualizacji danych. W projekcie rysuje wykresy kołowe (pie chart) i słupkowe (bar chart) pokazujące alokację portfela.

Komponenty: `PieChartView.tsx` (wykres kołowy), `BarChartView.tsx` (wykres słupkowy), `AllocationChart.tsx` (wrapper z przełącznikiem typu wykresu).

D3 operuje bezpośrednio na DOM (element SVG) przez `useRef` i `useEffect`:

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

### 4.10 Dokumentacja API: Swagger

**Swagger** (OpenAPI) — automatycznie generuje interaktywną dokumentację API. Dostępna pod `http://localhost:4000/api/docs`.

Jak to działa — dekoratory w kontrolerach i DTO:

```typescript
// W kontrolerze:
@ApiTags('Portfolios')                    // Grupuje w sekcję "Portfolios"
@ApiBearerAuth()                          // Pokazuje że wymaga JWT
@ApiOperation({ summary: 'Create a new portfolio' })  // Opis endpointu

// W DTO:
@ApiProperty({ example: 'My Portfolio', maxLength: 100 })  // Opis pola
```

Konfiguracja w `main.ts`:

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

### 4.11 Walidacja: class-validator + class-transformer

**class-validator** — sprawdza dane wejściowe za pomocą dekoratorów. Jeśli dane są niepoprawne, NestJS automatycznie zwraca 400 Bad Request.

**class-transformer** — transformuje zwykłe obiekty JSON w instancje klas (potrzebne, by dekoratory class-validator'a działały na zagnieżdżonych obiektach).

```typescript
// src/assets/dto/create-asset.dto.ts
export class CreateAssetDto {
  @IsEnum(AssetType)           // Musi być jednym z: STOCK, CRYPTO, CASH, METAL
  type: AssetType;

  @IsString()                  // Musi być stringiem
  @IsNotEmpty()                // Nie może być pusty
  @MaxLength(20)               // Max 20 znaków
  symbol: string;

  @IsNumber()                  // Musi być liczbą
  amount: number;

  @IsDateString()              // Musi być datą w formacie ISO
  @IsOptional()                // Pole opcjonalne
  purchaseDate?: string;
}
```

**ValidationPipe** w `main.ts` włącza walidację globalnie:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // Usuwa pola, których nie ma w DTO
    forbidNonWhitelisted: true,   // Zwraca błąd jeśli przesłano nieznane pole
  }),
);
```

### 4.12 Bezpieczeństwo: Helmet + CORS

**Helmet** — middleware dodający nagłówki bezpieczeństwa HTTP (np. `X-Content-Type-Options`, `Strict-Transport-Security`). Jedna linia kodu:

```typescript
app.use(helmet());
```

**CORS** (Cross-Origin Resource Sharing) — pozwala frontendowi (localhost:3000) komunikować się z backendem (localhost:4000):

```typescript
app.enableCors({
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
});
```

### 4.13 Docker i Docker Compose

**Docker** — uruchamia aplikacje w izolowanych kontenerach.

**Docker Compose** (`docker-compose.yml`) — definiuje i uruchamia wiele kontenerów jednocześnie. W projekcie:

| Serwis | Obraz | Port | Opis |
|--------|-------|------|------|
| `postgres` | `postgres:16-alpine` | 5432 | Główna baza SQL |
| `pgadmin` | `dpage/pgadmin4` | 5050 | Panel admina PostgreSQL |
| `redis` | `redis:7-alpine` | 6379 | Cache z AOF persistence |
| `dynamodb-local` | `amazon/dynamodb-local` | 8000 | Baza NoSQL (do przyszłych feature'ów) |
| `dynamodb-admin` | `aaronshaf/dynamodb-admin` | 8001 | Panel admina DynamoDB |

```bash
# Uruchom wszystkie kontenery w tle
docker-compose up -d

# Sprawdź status
docker-compose ps

# Zatrzymaj
docker-compose down

# Zatrzymaj i usuń dane (volumes)
docker-compose down -v
```

**Volumes** — trwałe przechowywanie danych:
- `postgres_data` — dane PostgreSQL (named volume, zarządzany przez Docker)
- `redis_data` — dane Redis (AOF, przetrwają restart)
- `./docker/dynamodb` — dane DynamoDB (bind mount, na dysku w folderze projektu)

---

## 5. Backend — szczegółowy opis

### 5.1 Punkt wejścia: main.ts

`src/main.ts` to plik startowy. Tworzy aplikację NestJS i konfiguruje:

1. **Helmet** — nagłówki bezpieczeństwa
2. **CORS** — dostęp z frontendu
3. **ValidationPipe** — globalna walidacja DTO
4. **Swagger** — dokumentacja API pod `/api/docs`
5. **Nasłuchuje** na porcie z `API_PORT` (domyślnie 4000)

### 5.2 Moduł główny: AppModule

`AppModule` importuje wszystkie inne moduły i konfiguruje:

```typescript
@Module({
  imports: [
    PrismaModule,              // Baza danych (globalny)
    RedisModule,               // Cache (globalny)
    ConfigModule.forRoot({     // Zmienne środowiskowe
      isGlobal: true,          // Dostępny wszędzie
      envFilePath: [           // Szuka .env w dwóch lokalizacjach
        resolve(process.cwd(), '../../.env'),   // Root monorepo
        resolve(process.cwd(), '.env'),          // apps/api/
      ],
    }),
    AuthModule,                // Autentykacja
    PortfoliosModule,          // Portfele
    AssetsModule,              // Aktywa
    PricingModule,             // Ceny z zewnętrznych API
    UsersModule,               // Użytkownicy
  ],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },  // ← Globalny guard JWT
  ],
})
export class AppModule {}
```

**Kluczowe:** `APP_GUARD` z `JwtAuthGuard` sprawia, że **każdy endpoint domyślnie wymaga JWT**. Żeby endpoint był publiczny, musisz dodać dekorator `@Public()`.

### 5.3 Moduł autentykacji: AuthModule

**Pliki:**
- `auth.module.ts` — rejestruje Passport z strategią `cognito-jwt`
- `auth.service.ts` — `syncUser()` — upsert (create or update) usera w bazie po zalogowaniu
- `auth.controller.ts` — `GET /auth/me` (zwraca dane usera), `DELETE /auth/account` (usuwa konto)
- `strategies/cognito-jwt.strategy.ts` — weryfikuje JWT, wyciąga `sub`, `email`, sync'uje usera
- `guards/jwt-auth.guard.ts` — sprawdza czy request ma valid JWT (lub `@Public()`)
- `decorators/public.decorator.ts` — `@Public()` = endpoint nie wymaga JWT
- `decorators/current-user.decorator.ts` — `@CurrentUser()` = wyciąga dane zalogowanego usera z request'a

**Przepływ autentykacji w kodzie:**

```
Żądanie HTTP z nagłówkiem Authorization: Bearer <token>
    ↓
JwtAuthGuard.canActivate()
    ↓ (sprawdza czy @Public())
CognitoJwtStrategy (passport-jwt)
    ↓ (weryfikuje podpis JWT w JWKS Cognito)
CognitoJwtStrategy.validate(payload)
    ↓ (upsert user w bazie)
    ↓ (zwraca { sub, email, userId })
request.user = { sub, email, userId }
    ↓
@CurrentUser('userId') → wyciąga userId z request.user
    ↓
Kontroler wykonuje logikę
```

### 5.4 Moduł bazy danych: PrismaModule

```typescript
@Global()       // ← Dostępny we WSZYSTKICH modułach bez importowania
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

`PrismaService` rozszerza auto-generowanego `PrismaClient` (z `src/generated/prisma/`). Dzięki temu w serwisach można pisać:

```typescript
constructor(private readonly prisma: PrismaService) {}

// Prisma daje type-safe API:
const user = await this.prisma.user.findUnique({ where: { id } });
const portfolios = await this.prisma.portfolio.findMany({
  where: { userId },
  include: { assets: true },
});
```

### 5.5 Moduł cache: RedisModule

```typescript
@Global()       // ← Dostępny wszędzie
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
```

`RedisService` łączy się z Redis przy starcie aplikacji i zapewnia 3 metody:

| Metoda | Opis |
|--------|------|
| `get<T>(key)` | Pobiera wartość z Redis, deserializuje JSON |
| `set<T>(key, data, ttlSeconds)` | Zapisuje wartość z automatycznym wygaśnięciem |
| `del(key)` | Usuwa klucz |

**Graceful degradation** — jeśli Redis nie jest dostępny:
- `get()` zwraca `null`
- `set()` nic nie robi
- Aplikacja działa dalej, tylko bez cache'a

### 5.6 Moduł portfeli: PortfoliosModule

**Endpointy:**

| Metoda | URL | Opis |
|--------|-----|------|
| `POST` | `/portfolios` | Utwórz portfel |
| `GET` | `/portfolios` | Lista portfeli użytkownika |
| `GET` | `/portfolios/:id` | Pobierz portfel z aktywami |
| `PATCH` | `/portfolios/:id` | Aktualizuj portfel |
| `DELETE` | `/portfolios/:id` | Usuń portfel (kaskadowo z aktywami) |

**Bezpieczeństwo:** Każdy endpoint sprawdza, czy portfel należy do zalogowanego użytkownika (`userId`). Jeśli nie — `ForbiddenException` (403).

### 5.7 Moduł aktywów: AssetsModule

**Endpointy** (zagnieżdżone pod portfelem):

| Metoda | URL | Opis |
|--------|-----|------|
| `POST` | `/portfolios/:id/assets` | Dodaj aktywa |
| `PATCH` | `/portfolios/:id/assets/:assetId` | Edytuj aktywa |
| `DELETE` | `/portfolios/:id/assets/:assetId` | Usuń aktywa |

**Specjalna logika w `AssetsService`:**

1. **Walidacja symbolu** — przed dodaniem aktywa sprawdza w zewnętrznym API czy symbol istnieje (np. czy `AAPL` to prawdziwa akcja)
2. **Limity per-typ** — max 50 akcji, 30 krypto, 15 walut, 4 metale na portfel
3. **Weryfikacja własności** — sprawdza czy portfel należy do użytkownika

### 5.8 Moduł cenowy: PricingModule

To najciekawszy moduł — obsługuje 4 zewnętrzne API za pomocą wzorca **Strategy Pattern**:

```typescript
// Interface — kontrakt dla każdego providera
export interface PriceProvider {
  getSymbols(search?: string): Promise<SymbolInfo[]>;
  getQuote(symbol: string): Promise<QuoteResult | null>;
  getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>>;
}

// PricingService — mapuje typ aktywa na providera
private readonly providers: Record<AssetType, PriceProvider> = {
  STOCK: this.finnhub,           // FinnhubProvider
  CRYPTO: this.coingecko,        // CoinGeckoProvider
  CASH: this.exchangeRate,       // ExchangeRateProvider
  METAL: this.goldapi,           // GoldApiProvider
};
```

**Endpointy:**

| Metoda | URL | Opis |
|--------|-----|------|
| `GET` | `/pricing/symbols?type=STOCK&search=AAPL` | Szukaj symboli |
| `POST` | `/pricing/quotes` | Pobierz ceny batch'em |
| `GET` | `/pricing/exchange-rate?from=EUR&to=USD` | Kurs wymiany |
| `GET` | `/pricing/portfolio-value/:id` | Wartość portfela w USD |

**Providery:**

| Provider | API | Darmowy limit | Opis |
|----------|-----|---------------|------|
| `FinnhubProvider` | Finnhub | 60 req/min | Akcje giełdowe (US) |
| `CoinGeckoProvider` | CoinGecko | ~30 req/min | Kryptowaluty (top 250) |
| `ExchangeRateProvider` | open.er-api.com | 1 500 req/miesiąc | Kursy walut |
| `GoldApiProvider` | goldapi.io | 100 req/miesiąc | Złoto, srebro, platyna, pallad |

### 5.9 Moduł użytkowników: UsersModule

Prosty CRUD dla modelu `User`. Główne użycie to `AuthService.syncUser()` — tworzy lub aktualizuje użytkownika przy każdym zalogowaniu.

---

## 6. Baza danych — Prisma i PostgreSQL

### 6.1 Schemat bazy danych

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

Relacje:
  User 1 ──→ N Portfolio (onDelete: Cascade)
  Portfolio 1 ──→ N Asset (onDelete: Cascade)
```

**Cascade delete** — usunięcie User'a automatycznie usuwa jego Portfolio, a usunięcie Portfolio usuwa jego Assets.

**Enum `AssetType`:**
```prisma
enum AssetType {
  STOCK    // Akcje
  CRYPTO   // Kryptowaluty
  CASH     // Gotówka / waluty
  METAL    // Metale szlachetne
}
```

### 6.2 Jak dodać nową tabelę

Powiedzmy, że chcesz dodać tabelę `WatchlistItem`:

**Krok 1** — Edytuj `apps/api/prisma/schema.prisma`:

```prisma
model WatchlistItem {
  id        String    @id @default(uuid())
  userId    String
  type      AssetType
  symbol    String
  addedAt   DateTime  @default(now())

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, type, symbol])   // Unikalność: user nie może dodać tego samego symbolu dwa razy
}
```

**Krok 2** — Dodaj relację w modelu `User`:

```prisma
model User {
  // ... istniejące pola
  watchlistItems WatchlistItem[]
}
```

**Krok 3** — Wygeneruj klienta Prisma i zastosuj zmiany:

```bash
cd apps/api
pnpm prisma generate    # Generuje nowy klient TypeScript
pnpm prisma db push     # Stosuje zmiany do bazy (dev)
# LUB
pnpm prisma migrate dev --name add-watchlist  # Tworzy migrację SQL (production-ready)
```

**Krok 4** — Teraz możesz używać w serwisach:

```typescript
await this.prisma.watchlistItem.create({
  data: { userId, type: 'STOCK', symbol: 'AAPL' },
});

const watchlist = await this.prisma.watchlistItem.findMany({
  where: { userId },
});
```

---

## 7. Cache — Redis i strategia SWR

### 7.1 Jak działa cache z SWR

**SWR** (Stale-While-Revalidate) — strategia cache'owania, w której stare dane są zwracane natychmiast, a nowe pobierane w tle:

```
Żądanie o cenę AAPL
     ↓
PricingCacheService.getOrFetch('finnhub:quote:AAPL', fetcher, ttl)
     ↓
┌─────────────────────────────────────────────────────┐
│ 1. FRESH HIT (cache OK, < soft TTL)                │
│    → Zwróć dane natychmiast                         │
│    → Nic więcej nie rób                             │
│                                                     │
│ 2. STALE HIT (cache stary, soft < czas < hard TTL) │
│    → Zwróć STARE dane natychmiast (bez czekania!)   │
│    → W tle: pobierz nowe dane z API i zaktualizuj  │
│      cache (refreshInBackground)                    │
│                                                     │
│ 3. MISS (brak w cache, lub > hard TTL)              │
│    → Pobierz z zewnętrznego API                     │
│    → Zapisz w cache                                 │
│    → Zwróć dane                                     │
└─────────────────────────────────────────────────────┘
```

**Dlaczego SWR?** — Użytkownik **nigdy nie czeka** na wolne zewnętrzne API. Dostaje stale (stare, ale niedawne) dane od razu, a cache odświeża się w tle.

**Struktura danych w Redis** — dane zapisywane jako JSON "koperta":

```json
{
  "d": { "symbol": "AAPL", "price": 150.25, "currency": "USD" },
  "s": 1709400000
}
```

- `d` — dane (data)
- `s` — timestamp w sekundach, kiedy dane stają się "stale" (soft TTL)
- Redis `EX` — automatycznie usuwa klucz po hard TTL

### 7.2 TTL dla każdego API

| API | Darmowy limit | Soft TTL | Hard TTL | Wyjaśnienie |
|-----|---------------|----------|----------|-------------|
| **Finnhub** (quotes) | 60 req/min | 15 min | 30 min | Ceny akcji zmieniają się często, ale 15-min opóźnienie jest OK |
| **Finnhub** (symbols) | 60 req/min | 24 h | 48 h | Lista akcji rzadko się zmienia |
| **CoinGecko** (quotes) | ~30 req/min | 10 min | 20 min | Krypto — bardziej zmienne |
| **CoinGecko** (symbols) | ~30 req/min | 12 h | 24 h | Top 250 monet — stabilne |
| **ExchangeRate** | 1 500/miesiąc | 24 h | 48 h | Dane aktualizują się raz dziennie |
| **GoldAPI** (quotes) | 100/miesiąc | 48 h | 7 dni | Najbardziej ograniczone API — agresywny cache |

### 7.3 Rate Limiter

Finnhub nie ma endpointu batch'owego — jeśli masz 20 akcji, wysyłasz 20 osobnych requestów. Przy limicie 60/min to ryzykowne.

`RateLimiter` (plik `src/pricing/utils/rate-limiter.ts`) — sliding-window rate limiter:

```
Konfiguracja: max 50 req/min, max 5 równoczesnych

Żądanie 1 → OK, slot wolny
Żądanie 2 → OK, slot wolny
...
Żądanie 5 → OK, max concurrent osiągnięty
Żądanie 6 → KOLEJKA (czeka aż 1-5 się skończą)
...
Żądanie 51 → KOLEJKA (czeka aż minie okno 60s)
```

Excess requestów **nie jest odrzucany** — są kolejkowane i automatycznie wykonywane gdy slot się zwolni.

---

## 8. Frontend — szczegółowy opis

### 8.1 Routing i struktura stron

Next.js 16 używa **App Router** (folder `src/app/`). Każdy plik `page.tsx` to strona:

| Plik | URL | Opis |
|------|-----|------|
| `src/app/page.tsx` | `/` | Dashboard (główna strona) |
| `src/app/login/page.tsx` | `/login` | Strona logowania (Cognito Authenticator) |
| `src/app/layout.tsx` | — | Root layout (opakowuje wszystkie strony) |

### 8.2 Layout i providery

`layout.tsx` opakowuje wszystkie strony w drzewo providerów:

```
<html>
  <body>
    <StoreProvider>                   ← Redux Store
      <AuthProvider>                  ← Stan autentykacji (Cognito)
        <SettingsProvider>            ← Ustawienia (język, motyw, waluta...)
          <NotificationProvider>      ← Snackbar/notyfikacje
            <AppRouterCacheProvider>  ← Cache MUI dla SSR
              <AppThemeProvider>      ← Motyw MUI (light/dark)
                <AuthGuard>           ← Ochrona tras (redirect na /login)
                  {children}          ← Treść strony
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

**Kolejność ma znaczenie!** — `StoreProvider` musi być na zewnątrz `AuthProvider`, bo `AuthProvider` używa `fetchAuthSession` z Amplify, które jest niezależne od Redux.

### 8.3 Autentykacja po stronie frontu

**Konfiguracja AWS Amplify** (`src/lib/auth-config.ts`):

```typescript
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId,           // Z .env: AWS_COGNITO_USER_POOL_ID
      userPoolClientId,     // Z .env: AWS_COGNITO_CLIENT_ID
      loginWith: {
        email: true,
        oauth: { /* Google OAuth config */ },
      },
    },
  },
});
```

**AuthContext** (`src/contexts/AuthContext.tsx`):
- `user` — obiekt zalogowanego użytkownika (lub `null`)
- `isLoading` — czy trwa sprawdzanie sesji
- `signOut()` — wylogowanie
- `refresh()` — odświeżenie sesji

**AuthGuard** (`src/components/AuthGuard.tsx`):
- Sprawdza czy użytkownik jest zalogowany
- Jeśli nie — redirect na `/login`
- Jeśli tak (lub strona publiczna) — renderuje `{children}`
- Strony publiczne: `/login`

**Strona logowania** (`src/app/login/page.tsx`):
- Używa `<Authenticator>` z `@aws-amplify/ui-react`
- Po zalogowaniu redirect na `/`
- Obsługuje Google OAuth (jeśli `AWS_COGNITO_DOMAIN` jest ustawiony)

### 8.4 Redux Store i apiSlice

**Store** (`src/store/store.ts`):

```typescript
export const makeStore = () =>
  configureStore({
    reducer: {
      [apiSlice.reducerPath]: apiSlice.reducer,  // Jedyny reducer
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(apiSlice.middleware),  // RTK Query middleware
  });
```

**apiSlice** (`src/store/apiSlice.ts`) definiuje WSZYSTKIE endpointy API:

| Hook | Typ | Endpoint | Opis |
|------|-----|----------|------|
| `useGetPortfoliosQuery` | Query | `GET /portfolios` | Lista portfeli |
| `useGetPortfolioQuery` | Query | `GET /portfolios/:id` | Szczegóły portfela |
| `useCreatePortfolioMutation` | Mutation | `POST /portfolios` | Tworzenie portfela |
| `useUpdatePortfolioMutation` | Mutation | `PATCH /portfolios/:id` | Edycja portfela |
| `useDeletePortfolioMutation` | Mutation | `DELETE /portfolios/:id` | Usunięcie portfela |
| `useAddAssetMutation` | Mutation | `POST /portfolios/:id/assets` | Dodanie aktywa |
| `useUpdateAssetMutation` | Mutation | `PATCH /portfolios/:id/assets/:assetId` | Edycja aktywa |
| `useDeleteAssetMutation` | Mutation | `DELETE /portfolios/:id/assets/:assetId` | Usunięcie aktywa |
| `useDeleteAccountMutation` | Mutation | `DELETE /auth/account` | Usunięcie konta |
| `useSearchSymbolsQuery` | Query | `GET /pricing/symbols` | Szukanie symboli |
| `useGetBatchQuotesMutation` | Mutation | `POST /pricing/quotes` | Ceny batch |
| `useGetPortfolioValueQuery` | Query | `GET /pricing/portfolio-value/:id` | Wartość portfela |
| `useGetExchangeRateQuery` | Query | `GET /pricing/exchange-rate` | Kurs wymiany |

**Automatyczne dodawanie JWT** — `prepareHeaders` w `baseQuery`:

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

### 8.5 Komponenty dashboardu

Dashboard (`src/app/page.tsx`) renderuje 3 główne panele (w kolejności ustawionej przez użytkownika):

| Panel | Komponent | Opis |
|-------|-----------|------|
| `chart` | `AllocationChart` | Wykres kołowy/słupkowy alokacji |
| `table` | `DashboardAssetsTable` | Tabela aktywów z cenami |
| `portfolios` | `PortfolioList` | Lista kart portfeli |

**Opis kluczowych komponentów:**

| Komponent | Plik | Opis |
|-----------|------|------|
| `DashboardAppBar` | `DashboardAppBar.tsx` | Górny pasek nawigacji z logo, awatarem i przyciskiem ustawień |
| `PortfolioCard` | `PortfolioCard.tsx` | Karta jednego portfela (nazwa, liczba aktywów, przyciski) |
| `PortfolioList` | `PortfolioList.tsx` | Lista `PortfolioCard` + pusty stan |
| `PortfolioFilter` | `PortfolioFilter.tsx` | Filtr wielokrotnego wyboru portfeli |
| `CreatePortfolioDialog` | `CreatePortfolioDialog.tsx` | Dialog tworzenia nowego portfela |
| `ManagePortfolioDialog` | `ManagePortfolioDialog.tsx` | Dialog zarządzania aktywami portfela |
| `AssetForm` | `AssetForm.tsx` | Formularz dodawania/edycji aktywa (typ, symbol, ilość, data) |
| `AssetTable` | `AssetTable.tsx` | Tabela aktywów wewnątrz `ManagePortfolioDialog` |
| `AllocationChart` | `AllocationChart.tsx` | Wrapper z przełącznikiem pie/bar |
| `PieChartView` | `PieChartView.tsx` | Wykres kołowy D3 |
| `BarChartView` | `BarChartView.tsx` | Wykres słupkowy D3 |
| `DashboardAssetsTable` | `DashboardAssetsTable.tsx` | Sortowalna tabela wszystkich aktywów |
| `SettingsDrawer` | `SettingsDrawer.tsx` | Szuflada ustawień (motyw, język, waluta, etc.) |
| `ConfirmDialog` | `ConfirmDialog.tsx` | Generyczny dialog potwierdzenia usunięcia |

### 8.6 Hook useDashboard

`useDashboard()` (`src/hooks/useDashboard.ts`) — centralizuje całą logikę dashboardu:

- Pobiera listę portfeli (`useGetPortfoliosQuery`)
- Zarządza stanem formularza aktywów
- Obsługuje tworzenie, usuwanie portfeli
- Obsługuje dodawanie, edycję, usuwanie aktywów
- Zarządza dialogami potwierdzenia (`ConfirmDialog`)
- Wyświetla notyfikacje sukcesu/błędu

**Dlaczego hook?** — Separuje logikę od prezentacji. Komponent `page.tsx` jest czysty — odpowiada tylko za layout, a `useDashboard` za stan i akcje.

### 8.7 Konteksty (Settings, Notification, Auth)

**SettingsContext** — przechowuje preferencje użytkownika w `localStorage`:

| Ustawienie | Typ | Domyślne | Opcje |
|------------|-----|----------|-------|
| `language` | `Language` | `'en'` | `'en'`, `'pl'` |
| `currency` | `Currency` | `'USD'` | `'USD'`, `'EUR'`, `'PLN'` |
| `themeMode` | `ThemeMode` | `'system'` | `'system'`, `'light'`, `'dark'` |
| `dateFormat` | `DateFormat` | `'DD/MM/YYYY'` | `'DD/MM/YYYY'`, `'MM/DD/YYYY'`, `'YYYY/MM/DD'` |
| `panelOrder` | `PanelId[]` | `['chart','table','portfolios']` | Każda permutacja |

**NotificationContext** — wyświetla notyfikacje Snackbar:

```tsx
const { showNotification } = useNotification();
showNotification('Portfel utworzony');              // Sukces (domyślnie)
showNotification('Coś poszło nie tak', 'error');   // Błąd
```

### 8.8 Internacjonalizacja (i18n)

System tłumaczeń jest prosty — pliki `src/i18n/en.ts` i `src/i18n/pl.ts` eksportują obiekty z kluczami:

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

**Użycie:**

```tsx
const { t } = useTranslation();
<Typography>{t('newPortfolio')}</Typography>
// Wyświetli "New Portfolio" lub "Nowy portfel" zależnie od języka
```

`useTranslation()` bierze aktualny język z `SettingsContext`.

### 8.9 Motywy (theming)

`AppThemeProvider` (`src/components/AppThemeProvider.tsx`) tworzy motyw MUI na podstawie ustawień:

- **Light mode** — jasne tło, ciemny tekst, primary color `#000959` (ciemnoniebieski)
- **Dark mode** — ciemne tło, jasny tekst, primary color `#d4af37` (złoty)
- **System** — automatycznie na podstawie preferencji systemu

Tło strony to obrazek (`light.jpg` / `dark.jpeg`) z `background-attachment: fixed`.

---

## 9. Jak dodawać nowe funkcjonalności

### 9.1 Nowy endpoint w backendzie

**Przykład:** Dodajmy endpoint `GET /portfolios/:id/summary` — zwraca podsumowanie portfela.

**Krok 1** — Dodaj metodę w serwisie (`portfolios.service.ts`):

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

**Krok 2** — Dodaj endpoint w kontrolerze (`portfolios.controller.ts`):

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

**Gotowe!** Endpoint jest automatycznie chroniony JWT (globalny guard) i widoczny w Swagger.

### 9.2 Nowa podstrona na frontendzie

**Przykład:** Dodajmy stronę `/analytics`.

**Krok 1** — Utwórz plik `src/app/analytics/page.tsx`:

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
        {/* Tutaj dodaj wykresy, tabele, etc. */}
      </Container>
    </>
  );
}
```

**Krok 2** — Next.js automatycznie zarejestruje trasę `/analytics` (plikowy routing).

**Krok 3** — Dodaj link w nawigacji (np. w `DashboardAppBar.tsx`):

```tsx
import { useRouter } from 'next/navigation';

const router = useRouter();
<Button onClick={() => router.push('/analytics')}>Analytics</Button>
```

### 9.3 Nowy komponent React

**Zasady w projekcie:**

1. Komponenty dashboardu → `src/components/dashboard/`
2. Generyczne komponenty → `src/components/`
3. Używaj `'use client'` na górze (bo cała apka jest CSR)
4. Użyj MUI do UI
5. Dodaj tłumaczenia do `src/i18n/en.ts` i `src/i18n/pl.ts`

**Przykład:**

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

Nie zapomnij dodać eksportu w `src/components/dashboard/index.ts`:

```typescript
export { AssetCard } from './AssetCard';
```

### 9.4 Nowa tabela w bazie danych

Szczegółowy opis w sekcji [6.2 Jak dodać nową tabelę](#62-jak-dodać-nową-tabelę). Podsumowanie kroków:

1. Edytuj `apps/api/prisma/schema.prisma` — dodaj model
2. `pnpm prisma generate` — generuj klienta
3. `pnpm prisma db push` — zastosuj w bazie
4. Utwórz moduł NestJS (module, controller, service, dto)
5. Zaimportuj moduł w `AppModule`

### 9.5 Nowy provider cenowy (zewnętrzne API)

**Przykład:** Dodajmy provider dla obligacji (bonds).

**Krok 1** — Dodaj nowy typ w Prisma schema:

```prisma
enum AssetType {
  STOCK
  CRYPTO
  CASH
  METAL
  BOND    // ← NOWY
}
```

**Krok 2** — Utwórz provider (`src/pricing/providers/bonds.provider.ts`):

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
    // Implementacja: pobierz listę dostępnych obligacji
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    return this.cache.getOrFetch<QuoteResult>(
      `bonds:quote:${symbol}`,
      () => this.fetchFromApi(symbol),
      { soft: 3600, hard: 7200 },   // 1h soft, 2h hard
    );
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    // Implementacja
  }

  private async fetchFromApi(symbol: string): Promise<QuoteResult | null> {
    // Implementacja: wywołanie zewnętrznego API
  }
}
```

**Krok 3** — Zarejestruj w `PricingModule`:

```typescript
providers: [
  // ... istniejące
  BondsProvider,
],
```

**Krok 4** — Dodaj mapowanie w `PricingService`:

```typescript
import { BondsProvider } from './providers/bonds.provider';

// W konstruktorze:
this.providers = {
  // ... istniejące
  [AssetType.BOND]: this.bonds,
};
```

**Krok 5** — Dodaj TTL w `PricingCacheService`:

```typescript
static readonly TTL = {
  // ... istniejące
  BONDS_QUOTE: { soft: 3600, hard: 7200 } as CacheTtl,
};
```

### 9.6 Nowy hook RTK Query

**Przykład:** Dodajmy endpoint do pobierania historii cen.

**Krok 1** — Dodaj endpoint w `apiSlice.ts`:

```typescript
endpoints: (builder) => ({
  // ... istniejące endpointy

  getPriceHistory: builder.query<
    { date: string; price: number }[],
    { type: string; symbol: string; days: number }
  >({
    query: ({ type, symbol, days }) =>
      `/pricing/history?type=${type}&symbol=${symbol}&days=${days}`,
  }),
}),
```

**Krok 2** — Wyeksportuj hook:

```typescript
export const {
  // ... istniejące
  useGetPriceHistoryQuery,
} = apiSlice;
```

**Krok 3** — Użyj w komponencie:

```tsx
const { data: history, isLoading } = useGetPriceHistoryQuery({
  type: 'STOCK',
  symbol: 'AAPL',
  days: 30,
});
```

### 9.7 Nowe tłumaczenie (i18n)

**Krok 1** — Dodaj klucz w `src/i18n/en.ts`:

```typescript
const en = {
  // ... istniejące
  analytics: 'Analytics',
  priceHistory: 'Price History',
};
```

**Krok 2** — Dodaj tłumaczenie w `src/i18n/pl.ts`:

```typescript
const pl = {
  // ... istniejące
  analytics: 'Analityka',
  priceHistory: 'Historia cen',
};
```

**Krok 3** — Użyj:

```tsx
const { t } = useTranslation();
<Typography>{t('analytics')}</Typography>
```

---

## 10. Uruchamianie projektu

### Wymagania

- **Node.js** >= 18
- **pnpm** 9 (`npm install -g pnpm`)
- **Docker** i **Docker Compose**
- Konto AWS z Cognito User Pool (lub istniejące dane w `.env`)

### Krok po kroku

```bash
# 1. Klonuj repozytorium
git clone <url> assetfolio
cd assetfolio

# 2. Zainstaluj zależności
pnpm install

# 3. Skopiuj i uzupełnij zmienne środowiskowe
cp .env.example .env
# Edytuj .env — uzupełnij Cognito, API keys, DATABASE_URL

# 4. Uruchom kontenery Docker (PostgreSQL, Redis, DynamoDB)
docker-compose up -d

# 5. Zainicjalizuj bazę danych
cd apps/api
pnpm prisma generate
pnpm prisma db push
cd ../..

# 6. Uruchom w trybie deweloperskim
pnpm dev
```

**Aplikacja będzie dostępna pod:**

| Serwis | URL |
|--------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/api/docs |
| pgAdmin | http://localhost:5050 |
| DynamoDB Admin | http://localhost:8001 |

---

## 11. Testy

Testy znajdują się obok testowanych plików (konwencja `*.spec.ts` / `*.test.tsx`).

### Backend (Jest)

```bash
cd apps/api

# Uruchom wszystkie testy
pnpm test

# Uruchom z watch mode
pnpm test:watch

# Uruchom z coverage
pnpm test:cov

# Uruchom konkretny plik
pnpm test -- rate-limiter
```

**Istniejące testy:**

| Plik | Testuje |
|------|---------|
| `rate-limiter.spec.ts` | Concurrency, sliding window, error propagation |
| `redis.service.spec.ts` | Połączenie, get/set/del, error handling |
| `pricing-cache.service.spec.ts` | SWR logic, fresh/stale hits, misses, background refresh |
| `finnhub.provider.spec.ts` | Symbol retrieval, quote fetching, rate limiting |
| `goldapi.provider.spec.ts` | Metal quotes, missing API key, unsupported symbols |
| `app.controller.spec.ts` | Health check endpoint |
| `portfolios.service.spec.ts` | CRUD, ownership verification |

**Jak pisać test (przykład):**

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

## 12. Zmienne środowiskowe

Wszystkie zmienne definiujesz w pliku `.env` w **roocie monorepo**:

| Zmienna | Wymagana | Opis |
|---------|----------|------|
| `POSTGRES_USER` | Tak | Użytkownik PostgreSQL |
| `POSTGRES_PASSWORD` | Tak | Hasło PostgreSQL |
| `POSTGRES_DB` | Tak | Nazwa bazy danych |
| `DATABASE_URL` | Tak | Connection string: `postgresql://USER:PASS@localhost:5432/DB` |
| `API_PORT` | Nie | Port API (domyślnie: 4000) |
| `CORS_ORIGIN` | Nie | Dozwolony origin (domyślnie: `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | Nie | URL API dla frontu (domyślnie: `http://localhost:4000`) |
| `AWS_COGNITO_REGION` | Tak | Region Cognito (np. `eu-north-1`) |
| `AWS_COGNITO_USER_POOL_ID` | Tak | ID User Pool |
| `AWS_COGNITO_CLIENT_ID` | Tak | ID App Client |
| `AWS_COGNITO_DOMAIN` | Nie | Domena Hosted UI (potrzebna dla Google OAuth) |
| `REDIS_HOST` | Nie | Host Redis (domyślnie: `localhost`) |
| `REDIS_PORT` | Nie | Port Redis (domyślnie: `6379`) |
| `FINNHUB_API_KEY` | Tak* | Klucz API Finnhub (akcje) |
| `COINGECKO_API_KEY` | Nie | Demo key CoinGecko (krypto; działa bez, ale wolniej) |
| `GOLDAPI_KEY` | Nie | Klucz GoldAPI.io (metale; bez klucza — metale bez cen) |
| `PGADMIN_DEFAULT_EMAIL` | Nie | Login do pgAdmin |
| `PGADMIN_DEFAULT_PASSWORD` | Nie | Hasło do pgAdmin |

*\* — bez tego klucza akcje nie będą pokazywać cen*

---

## 13. Przydatne komendy

### Root monorepo

```bash
pnpm dev              # Uruchom API + Client w dev mode
pnpm build            # Zbuduj wszystko
pnpm lint             # Sprawdź linter
pnpm format           # Formatuj kod (Prettier)
```

### Backend (apps/api)

```bash
pnpm dev              # NestJS dev mode
pnpm build            # Zbuduj do dist/
pnpm start:prod       # Uruchom produkcyjnie (z dist/)
pnpm test             # Testy jednostkowe
pnpm test:cov         # Testy z pokryciem kodu
pnpm test:e2e         # Testy end-to-end

# Prisma
pnpm prisma generate          # Generuj klienta TypeScript
pnpm prisma db push           # Zastosuj schemat do bazy (dev)
pnpm prisma migrate dev       # Utwórz i zastosuj migrację (production-ready)
pnpm prisma studio            # Otwórz GUI do przeglądania bazy
```

### Frontend (apps/client)

```bash
pnpm dev              # Next.js dev mode
pnpm build            # Zbuduj do .next/
pnpm start            # Uruchom produkcyjnie
pnpm lint             # ESLint
pnpm test             # Testy
```

### Docker

```bash
docker-compose up -d              # Uruchom wszystkie kontenery
docker-compose down               # Zatrzymaj kontenery
docker-compose down -v            # Zatrzymaj + usuń dane (volumes!)
docker-compose ps                 # Status kontenerów
docker-compose logs redis         # Logi Redis
docker-compose logs -f postgres   # Logi PostgreSQL (follow)
docker exec -it assetfolio-redis redis-cli  # Wejdź do Redis CLI
docker exec -it assetfolio-postgres psql -U user -d dbat  # Wejdź do PostgreSQL
```

### Redis CLI (przydatne komendy w kontenerze)

```bash
docker exec -it assetfolio-redis redis-cli

KEYS *                    # Lista wszystkich kluczy
GET finnhub:quote:AAPL    # Odczytaj wartość
TTL finnhub:quote:AAPL    # Ile sekund do wygaśnięcia
FLUSHALL                  # Wyczyść cały cache
INFO memory               # Zużycie pamięci
DBSIZE                    # Liczba kluczy
```

---

> **Powodzenia w rozwijaniu Assetfolio!** Jeśli masz pytania, sprawdź Swagger (`/api/docs`), testy jednostkowe (to świetna dokumentacja przez przykład), lub przeczytaj ten poradnik ponownie.
