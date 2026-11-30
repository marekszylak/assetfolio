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
   - 4.14 [Narzędzia testowe: Jest, Testing Library, Cypress, Storybook + Vitest](#414-narzędzia-testowe-jest-testing-library-cypress-storybook--vitest)
   - 4.15 [CI/CD: GitLab CI i bramki bezpieczeństwa](#415-cicd-gitlab-ci-i-bramki-bezpieczeństwa)
   - 4.16 [Infrastruktura jako kod: Terraform](#416-infrastruktura-jako-kod-terraform)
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
   - 5.10 [Health checki: liveness i readiness](#510-health-checki-liveness-i-readiness)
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
   - 8.10 [Czysta logika widoku (src/lib)](#810-czysta-logika-widoku-srclib)
   - 8.11 [Dostępność (WCAG 2.2 AA)](#811-dostępność-wcag-22-aa)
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

- **Zarejestrować się / zalogować** przez AWS Cognito (email + hasło lub Google OAuth) — albo, przy lokalnym developmencie (`AUTH_MODE=local`), jednym kliknięciem jako użytkownik demo, bez żadnego konta AWS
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
- **Korzystać z aplikacji wyłącznie klawiaturą i czytnikiem ekranu** — UI celuje w WCAG 2.2 AA (zob. [8.11](#811-dostępność-wcag-22-aa))

---

## 2. Architektura wysokopoziomowa

```
┌─────────────────────────────────────────────────────────┐
│                      Przeglądarka                       │
│                                                         │
│  Next.js 16 + React 19 + MUI + Redux (RTK Query)       │
│  AWS Amplify (Cognito auth) — pomijany w trybie local   │
│                                                         │
│  http://localhost:3000                                  │
└────────────────┬────────────────────────────────────────┘
                 │  HTTP (REST API)
                 │  Authorization: Bearer <JWT id_token>
                 │  (tryb local: Bearer local-dev-token)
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
     │PostgreSQL│ │  Redis  │ │    Zewnętrzne API        │
     │  :5432   │ │  :6379  │ │  Finnhub, CoinGecko,    │
     │          │ │         │ │  ExchangeRate, GoldAPI   │
     └──────────┘ └─────────┘ └─────────────────────────┘
```

**Przepływ żądania** (przykład: użytkownik otwiera dashboard):

1. Przeglądarka → Next.js renderuje stronę → React wywołuje `useGetPortfoliosQuery()`
2. RTK Query wysyła `GET /portfolios` z tokenem JWT w nagłówku
3. NestJS: `JwtAuthGuard` sprawdza token w AWS Cognito (JWKS) — albo, przy `AUTH_MODE=local`, tylko porównuje go ze stałym tokenem lokalnym i przypisuje żądanie do użytkownika demo (zob. [5.3](#53-moduł-autentykacji-authmodule))
4. `PortfoliosController.findAll()` → `PortfoliosService.findAll()` → Prisma → PostgreSQL
5. Odpowiedź wraca do frontendu → Redux zapisuje dane → React re-renderuje komponenty

---

## 3. Struktura katalogów

```
assetfolio/                        ← Root monorepo
├── apps/
│   ├── api/                       ← Backend (NestJS)
│   │   ├── prisma/
│   │   │   ├── schema.prisma      ← Definicja tabel bazy danych
│   │   │   ├── migrations/        ← Migracje SQL (aplikowane przez `prisma migrate deploy`)
│   │   │   └── seed.ts            ← Idempotentne dane demo dla trybu local
│   │   ├── prisma.config.ts       ← Konfiguracja Prisma 7 (schemat, ścieżka migracji, DATABASE_URL)
│   │   ├── test/                  ← Testy e2e HTTP (app.e2e-spec.ts, local-auth.e2e-spec.ts)
│   │   ├── Dockerfile             ← Obraz produkcyjny (non-root, HEALTHCHECK, bundle CA RDS)
│   │   ├── src/
│   │   │   ├── main.ts            ← Punkt wejścia (bootstrap + Swagger)
│   │   │   ├── app.setup.ts       ← Wspólna konfiguracja HTTP: helmet, CORS, ValidationPipe, shutdown hooks
│   │   │   ├── app.module.ts      ← Główny moduł NestJS
│   │   │   ├── app.controller.ts  ← Endpointy health (/, /health/live, /health/ready)
│   │   │   ├── app.service.ts     ← Logika liveness / readiness
│   │   │   ├── auth/              ← Autentykacja (Cognito JWT lub tryb local)
│   │   │   │   ├── auth-mode.ts   ← Wybór AUTH_MODE, token lokalny, użytkownik demo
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
│   │   │   │   ├── prisma.service.ts
│   │   │   │   └── pool-config.ts ← Konfiguracja puli pg, weryfikacja TLS dla Amazon RDS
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
│       ├── .storybook/            ← Konfiguracja Storybook 10 (main.ts, preview.tsx)
│       ├── cypress/               ← Cypress E2E (e2e/*.cy.ts, support/apiMock.ts, support/auth.ts)
│       ├── .env.e2e               ← Fałszywa, niesekretna konfiguracja tylko dla buildów E2E
│       ├── Dockerfile             ← Obraz produkcyjny (standalone Next.js, HEALTHCHECK)
│       ├── jest.config.ts         ← Testy jednostkowe / komponentów (jsdom)
│       ├── vitest.config.ts       ← Stories Storybooka jako testy w przeglądarce (Playwright + axe)
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx     ← Root layout (providery, skip link, synchronizacja <html lang>)
│       │   │   ├── page.tsx       ← Dashboard (strona główna)
│       │   │   ├── globals.css    ← Globalne style CSS
│       │   │   └── login/
│       │   │       └── page.tsx   ← Strona logowania (Cognito Authenticator lub logowanie demo)
│       │   ├── components/
│       │   │   ├── AppThemeProvider.tsx  ← Nakłada motyw MUI, globalny CSS focusu / reduced motion
│       │   │   ├── AuthGuard.tsx        ← Ochrona tras
│       │   │   ├── ConfirmDialog.tsx    ← Dialog potwierdzenia (role="alertdialog")
│       │   │   ├── PageLoader.tsx       ← Wskaźnik ładowania
│       │   │   ├── a11y/                ← SkipLink.tsx, HtmlLang.tsx
│       │   │   ├── *.stories.tsx        ← Stories Storybooka leżą obok komponentów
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
│       │   │       ├── assetTypeStyles.ts  ← Kolory / etykiety typów aktywów bez d3
│       │   │       ├── chartConstants.ts   ← Helpery d3: tooltipy, gradienty, aria-label
│       │   │       ├── __tests__/          ← Testy Jest komponentów dashboardu
│       │   │       └── index.ts         ← Barrel export
│       │   ├── contexts/
│       │   │   ├── AuthContext.tsx       ← Stan autentykacji (Cognito lub sesja lokalna)
│       │   │   ├── SettingsContext.tsx   ← Ustawienia użytkownika
│       │   │   └── NotificationContext.tsx ← Snackbar/notyfikacje
│       │   ├── hooks/
│       │   │   ├── useDashboard.ts      ← Logika dashboardu
│       │   │   └── useTranslation.ts    ← Hook tłumaczeń
│       │   ├── i18n/
│       │   │   ├── en.ts               ← Tłumaczenia angielskie
│       │   │   └── pl.ts               ← Tłumaczenia polskie
│       │   ├── lib/
│       │   │   ├── auth-config.ts      ← Konfiguracja AWS Amplify (pomijana w trybie local)
│       │   │   ├── authMode.ts         ← IS_LOCAL_AUTH, token lokalny, flaga sesji lokalnej
│       │   │   ├── portfolioValuation.ts ← Czysta logika wyceny (ceny, wartości, procenty)
│       │   │   ├── chartData.ts        ← Czysta agregacja wierszy wyceny do danych wykresu
│       │   │   ├── escapeHtml.ts       ← Escapowanie HTML dla tooltipów D3 (XSS)
│       │   │   ├── motion.ts           ← Helpery prefers-reduced-motion
│       │   │   └── a11y.ts             ← Styl visuallyHidden
│       │   ├── theme/
│       │   │   └── createAppTheme.ts   ← Fabryka motywu MUI (jasny / ciemny)
│       │   ├── store/
│       │   │   ├── store.ts            ← Redux store
│       │   │   ├── apiSlice.ts         ← RTK Query — endpointy API
│       │   │   └── StoreProvider.tsx   ← Provider Redux
│       │   ├── stories/                ← Strona wprowadzenia Storybooka + wspólne fixture'y stories
│       │   ├── test/                   ← Helpery Jest (render z providerami, fixture'y)
│       │   ├── assets/                 ← Obrazki (tła, vault)
│       │   └── constants/
│       │       └── assetTypes.ts       ← Stałe typów aktywów
│       ├── package.json
│       ├── next.config.ts
│       └── tsconfig.json
│
├── packages/
│   ├── eslint-config/             ← @repo/eslint-config — preset dla przyszłych współdzielonych pakietów (aplikacje go nie używają)
│   └── typescript-config/         ← @repo/typescript-config — preset dla przyszłych współdzielonych pakietów (aplikacje go nie używają)
│
├── infra/
│   └── terraform/                 ← Infrastruktura AWS (VPC, EC2, RDS, Cognito, monitoring)
│
├── docker/
│   └── dynamodb/                  ← Dane lokalne DynamoDB (bind mount, tylko profil `tools`)
│
├── docs/
│   ├── PORADNIK.md                ← Ten plik!
│   ├── GUIDE.md                   ← English version
│   └── DEPLOYMENT.md / WDROZENIE.md ← Wdrożenie produkcyjne (EN / PL)
│
├── docker-compose.yml             ← Serwisy do lokalnego developmentu (PostgreSQL + Redis; narzędzia za profilem)
├── docker-compose.ec2.yml         ← Produkcja na EC2 (gotowe obrazy z registry)
├── docker-compose.prod.yml        ← Samodzielny stack produkcyjny budowany ze źródeł
├── .github/workflows/ci.yml       ← ten sam pipeline na GitHub Actions
├── .gitlab-ci.yml                 ← Pipeline CI/CD (testy, skany bezpieczeństwa, build, deploy)
├── .gitleaksignore                ← Zweryfikowane false positive'y Gitleaks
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

`packages/eslint-config` (`@repo/eslint-config`) i `packages/typescript-config` (`@repo/typescript-config`) to presety zachowane dla przyszłych współdzielonych pakietów; obecnie żadna aplikacja od nich nie zależy — `apps/api` i `apps/client` mają własne `eslint.config.mjs` i `tsconfig.json`.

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

**NestJS** (wersja 11, `@nestjs/core` `^11.2.9`) to framework do budowania serwerowych aplikacji Node.js. Inspirowany Angular'em, używa:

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

**PostgreSQL** — relacyjna baza danych SQL (wersja 16). Lokalnie działa w Dockerze; w produkcyjnej konfiguracji EC2 (`docker-compose.ec2.yml`) jest to Amazon RDS (zob. [4.16](#416-infrastruktura-jako-kod-terraform)).

**Prisma** (wersja 7, `^7.10.1`, z adapterem sterownika `@prisma/adapter-pg`) — ORM (Object-Relational Mapping) dla Node.js. Zamiast pisać surowe SQL, piszesz:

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

Projekt używa **Prisma 7**: wygenerowany klient trafia do `src/generated/prisma` (w `.gitignore`, tworzony przez `prisma generate`), a CLI czyta URL bazy i ścieżkę migracji z `apps/api/prisma.config.ts`, a nie ze `schema.prisma`.

**`PrismaService`** — opakowuje klienta Prisma w serwis NestJS (uproszczone):

```typescript
// src/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    const poolConfig = buildPoolConfig(connectionString, {   // ← TLS dla Amazon RDS, zob. 5.4
      caPath: config.get<string>('DB_SSL_CA_PATH'),
      rejectUnauthorized: config.get<string>('DB_SSL_REJECT_UNAUTHORIZED'),
    });
    const adapter = new PrismaPg(new Pool(poolConfig));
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
- `auth-mode.ts` — wybiera tryb autentykacji na podstawie `AUTH_MODE`

**Tryb local (`AUTH_MODE=local`)** — do developmentu bez konta AWS. Cognito i Amplify nie są wtedy w ogóle używane: klient wysyła stały token `local-dev-token`, a API przypisuje każde żądanie z tym tokenem do jednego użytkownika demo (`demo@assetfolio.local`). API odmawia startu w tym trybie, gdy `NODE_ENV=production`. Szczegóły: [5.3](#53-moduł-autentykacji-authmodule) (API) i [8.3](#83-autentykacja-po-stronie-frontu) (klient).

### 4.6 Frontend: Next.js 16 + React 19

Wersje w `apps/client/package.json`: Next.js `16.4.5`, React `19.2.3`. Next.js buduje z `output: 'standalone'` (używane przez obraz Dockera).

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

**MUI 7** (`@mui/material` `^7.3.7`) — biblioteka komponentów React (Google Material Design). Zamiast pisać HTML/CSS od zera:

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
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      // Automatycznie dodaje token JWT do każdego żądania
      // (w trybie local: zamiast niego stały token lokalny — zob. 8.4)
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

**Co prawdziwe komponenty wykresów dodają do tego szkicu:**

- **Przygotowanie danych nie siedzi w komponentach** — `AllocationChart` wywołuje czyste funkcje `buildValuationRows()` (`src/lib/portfolioValuation.ts`) i `aggregateChartData()` (`src/lib/chartData.ts`), testowane jednostkowo bez D3 i bez DOM (zob. [8.10](#810-czysta-logika-widoku-srclib)).
- **Ochrona przed XSS w tooltipach** — tooltipy są renderowane przez `.html()` z D3, a nazwy portfeli, symbole i opisy to dane wprowadzane przez użytkownika. `buildTooltipHtml()` w `chartConstants.ts` przepuszcza każdą taką wartość przez `escapeHtml()` (`src/lib/escapeHtml.ts`).
- **Obsługa klawiatury i czytnika ekranu** — każdy wycinek / słupek dostaje `tabindex="0"`, `role="button"` i `aria-label` budowany przez `datumAriaLabel()` (symbol, typ, wartość, udział w całości). Focus pokazuje tooltip obok elementu; Enter / Spacja (`isActivationKey()`) wywołują tę samą akcję co kliknięcie (otwarcie aktywa do edycji). Czysto dekoracyjne części SVG (osie, siatka, etykieta środka) mają `aria-hidden`.
- **Ograniczony ruch** — czasy przejść idą przez `motionDuration()` (`src/lib/motion.ts`), które zwraca `0`, gdy system prosi o ograniczenie animacji.
- **Podział bundla** — `assetTypeStyles.ts` zawiera kolory i etykiety typów aktywów bez zależności od d3, więc komponenty niebędące wykresami (tabele, karty) importują je bez wciągania `d3` do swojego bundla; `chartConstants.ts` re-eksportuje je razem z helperami d3.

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

**ValidationPipe** w `configureApp()` (`src/app.setup.ts`, wywoływane z `main.ts`) włącza walidację globalnie:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // Usuwa pola, których nie ma w DTO
    forbidNonWhitelisted: true,   // Zwraca błąd jeśli przesłano nieznane pole
  }),
);
```

### 4.12 Bezpieczeństwo: Helmet + CORS

Oba są konfigurowane w `configureApp()` w `src/app.setup.ts`. Funkcja jest współdzielona przez `main.ts` i testy e2e HTTP (`apps/api/test/*.e2e-spec.ts`), więc testy sprawdzają dokładnie te same nagłówki, CORS i reguły walidacji co działający serwer. Wywołuje też `app.enableShutdownHooks()`, dzięki czemu połączenia Prisma i Redis są czysto zamykane przy `SIGTERM` (`docker stop`, redeploy).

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

**Docker Compose** (`docker-compose.yml`) — definiuje i uruchamia wiele kontenerów jednocześnie. Przy lokalnym developmencie domyślnie startują tylko dwa serwisy, których API faktycznie potrzebuje; panele administracyjne i DynamoDB Local są za profilem Compose `tools`:

| Serwis | Obraz | Port | Uruchamiany przez | Opis |
|--------|-------|------|-------------------|------|
| `postgres` | `postgres:16-alpine` | 5432 | domyślnie | Główna baza SQL (healthcheck `pg_isready`) |
| `redis` | `redis:7-alpine` | 6379 | domyślnie | Cache: persystencja AOF, `maxmemory 128mb`, `allkeys-lru` (healthcheck `redis-cli ping`) |
| `pgadmin` | `dpage/pgadmin4` | 5050 | `--profile tools` | Panel admina PostgreSQL (czeka na zdrowy `postgres`) |
| `dynamodb-local` | `amazon/dynamodb-local` | 8000 | `--profile tools` | Baza NoSQL (kod aplikacji jeszcze jej nie używa) |
| `dynamodb-admin` | `aaronshaf/dynamodb-admin` | 8001 | `--profile tools` | Panel admina DynamoDB |

```bash
# Uruchom PostgreSQL + Redis w tle (wszystko, czego potrzebuje aplikacja)
docker compose up -d

# Dodatkowo uruchom pgAdmin, DynamoDB Local i jego panel
docker compose --profile tools up -d

# Sprawdź status (wraz z health)
docker compose ps

# Zatrzymaj
docker compose down

# Zatrzymaj i usuń dane (volumes)
docker compose down -v
```

> Komendy używają Compose v2 (`docker compose`). Stary binarny `docker-compose` przyjmuje te same argumenty.

**Volumes** — trwałe przechowywanie danych:
- `postgres_data` — dane PostgreSQL (named volume, zarządzany przez Docker)
- `redis_data` — dane Redis (AOF, przetrwają restart)
- `./docker/dynamodb` — dane DynamoDB (bind mount, na dysku w folderze projektu; tylko profil `tools`)

**Obrazy produkcyjne** (`apps/api/Dockerfile`, `apps/client/Dockerfile`) — wieloetapowe buildy na `node:22-alpine`:

| | Obraz API | Obraz klienta |
|---|-----------|---------------|
| Build | `pnpm install --frozen-lockfile`, `prisma generate`, `nest build`, `pnpm deploy --prod` | `next build` z `output: 'standalone'`; wartości `NEXT_PUBLIC_*` / Cognito jako build args |
| Użytkownik w runtime | `node` (non-root, pliki `chown` na niego) | `nextjs` (uid 1001, non-root) |
| HEALTHCHECK | `GET /health/live` przez `node -e "fetch(...)"` | `GET /login` przez `node -e "fetch(...)"` |
| Hardening | corepack usunięty, npm zaktualizowany (zostaje dla `npx prisma migrate deploy`); bundle CA Amazon RDS w `/etc/ssl/certs/rds-global-bundle.pem` (`DB_SSL_CA_PATH`) | npm, npx i corepack usunięte — serwer standalone potrzebuje tylko `node` |

Produkcyjne pliki Compose (`docker-compose.ec2.yml`, `docker-compose.prod.yml`) używają `depends_on: condition: service_healthy`, więc `client` startuje dopiero, gdy `api` zgłosi stan healthy, a `api` dopiero po swoich zależnościach (Redis; w `docker-compose.prod.yml` także PostgreSQL). Kroki wdrożenia: `docs/DEPLOYMENT.md` (EN) / `docs/WDROZENIE.md` (PL).

### 4.14 Narzędzia testowe: Jest, Testing Library, Cypress, Storybook + Vitest

| Warstwa | Narzędzie | Gdzie | Co sprawdza |
|---------|-----------|-------|-------------|
| API unit | Jest 30 + ts-jest | `apps/api/src/**/*.spec.ts` | Serwisy, providery, cache, rate limiter, tryb auth, konfiguracja puli |
| API e2e HTTP | Jest + Supertest + `@nestjs/testing` | `apps/api/test/*.e2e-spec.ts` | Prawdziwy `AppModule` przez HTTP, z Prisma / Redis zastąpionymi mockami |
| Klient unit / komponenty | Jest 29 (jsdom) + Testing Library + `jest-axe` | `apps/client/src/**/__tests__/` | Czysta logika, komponenty, konteksty; sprawdzenia axe na wyrenderowanych komponentach |
| Klient E2E | Cypress 15 + `@testing-library/cypress` + `cypress-axe` | `apps/client/cypress/` | Pełne ścieżki użytkownika na buildzie produkcyjnym, API zastąpione stubem |
| Katalog komponentów + a11y | Storybook 10 + `@storybook/addon-vitest` (Vitest 5, Chromium przez Playwright) | `*.stories.tsx` obok komponentów | Każda story renderowana w prawdziwej przeglądarce, uruchamiane funkcje `play`, naruszenia axe WCAG A/AA przerywają przebieg |

Komendy i szczegóły: [11. Testy](#11-testy).

### 4.15 CI/CD: GitLab CI i bramki bezpieczeństwa

Pipeline jest zdefiniowany w `.gitlab-ci.yml`. Uruchamia się dla merge requestów i dla `master`; etapy: `test` → `build` → `scan` → `deploy`.

| Job | Etap | Kiedy | Co robi |
|-----|------|-------|---------|
| `test:lint` | test | MR + master | `pnpm lint`, `check-types` i `check-types:e2e` klienta |
| `test:api` | test | MR + master | Jest API z coverage, potem e2e HTTP API (`test:e2e`) |
| `test:client` | test | MR + master | Jest klienta z coverage (raport Cobertura) |
| `test:e2e` | test | MR + master | Cypress w obrazie `cypress/included:15.21.1` (`pnpm --filter client test:e2e`) |
| `test:storybook-a11y` | test | MR + master | `pnpm --filter client test:storybook` w obrazie Playwright |
| `security:secrets` | test | MR + master | Gitleaks po całej historii gita; zweryfikowane false positive'y w `.gitleaksignore` |
| `security:sast` | test | MR + master | Semgrep (`p/typescript`, `p/nodejsscan`, `p/react`, `p/nextjs`, `p/jwt`, `p/dockerfile`), błąd od poziomu WARNING |
| `security:dependencies` | test | MR + master | `trivy fs` — naprawialne CVE HIGH/CRITICAL i błędy konfiguracji przerywają job |
| `infra:validate` | test | zmiany w `infra/**` | `terraform fmt -check`, `init -backend=false`, `validate` |
| `infra:checkov` | test | zmiany w `infra/**` | Skan polityk Checkov na kodzie Terraform |
| `build:storybook` | build | MR + master | Statyczny build Storybooka |
| `build:api`, `build:client` | build | master | Build i push obrazów Dockera do GitLab Container Registry |
| `security:images` | scan | master | `trivy image` na świeżo zbudowanych obrazach — naprawialne CVE HIGH/CRITICAL blokują deploy |
| `pages` | deploy | master | Publikuje Storybooka na GitLab Pages |
| `deploy:production` | deploy | master, **ręcznie** | SSH na hosta EC2, `docker compose -f docker-compose.ec2.yml ... pull api client`, potem `up -d --wait` |

`up -d --wait` kończy się dopiero, gdy kontenery zgłoszą stan healthy (HEALTHCHECK-i Dockera, zob. 4.13), więc deploy, który nie wstanie, oblewa job.

**Lustro na GitHub Actions.** Głównym repo jest GitLab, a push mirror GitLaba kopiuje każdą gałąź na [github.com/marekszylak/assetfolio](https://github.com/marekszylak/assetfolio), gdzie `.github/workflows/ci.yml` uruchamia te same joby (te same nazwy, przypięte obrazy narzędzi i progi bramek). Workflow działa dla pull requestów do `master` i pushy na `master` / `develop`. Różnice między platformami:

| GitLab CI | GitHub Actions |
|-----------|----------------|
| GitLab Container Registry, `CI_REGISTRY_*` | GHCR (`ghcr.io/marekszylak/assetfolio/{api,client}`), wbudowany `GITHUB_TOKEN` |
| Chronione zmienne CI/CD | **Variables** repozytorium (`NEXT_PUBLIC_*`, `AWS_COGNITO_*` – publiczne wartości z builda) i **Secrets** (`EC2_SSH_KEY`, `EC2_HOST`, `EC2_USER`) |
| Raport SAST GitLaba | SARIF z Semgrepa i Gitleaksa w **Security → Code scanning** |
| GitLab Pages | GitHub Pages (`actions/deploy-pages`, Settings → Pages → Source: GitHub Actions) |
| Deploy z `when: manual` | Środowisko `production` z wymaganym zatwierdzającym |
| `rules: changes: infra/**` | `dorny/paths-filter` |

Deploy z GitHuba eksportuje `ASSETFOLIO_API_IMAGE` / `ASSETFOLIO_CLIENT_IMAGE` wskazujące obrazy wdrażanego commita w GHCR. Mają one pierwszeństwo przed `.env.production`, więc każda z platform może wdrożyć aplikację bez zmian na serwerze.

### 4.16 Infrastruktura jako kod: Terraform

`infra/terraform` opisuje środowisko AWS, na które wdrażana jest aplikacja: jeden host Dockera (EC2) za Cloudflare, RDS PostgreSQL w prywatnych podsieciach, Cognito i alarmy CloudWatch. Moduły:

| Moduł | Zawartość |
|-------|-----------|
| `network` | VPC, 2 publiczne + 2 prywatne podsieci, IGW, tablice routingu (podsieci RDS bez trasy do internetu) |
| `app-host` | EC2 (Amazon Linux 2023), Elastic IP, security group, rola IAM; tylko IMDSv2, szyfrowany gp3, SSM Session Manager |
| `database` | RDS PostgreSQL, hasło w Secrets Manager, `rds.force_ssl`, backupy |
| `cognito` | User pool, domena Hosted UI, klient SPA bez sekretu, opcjonalny IdP Google |
| `monitoring` | Temat SNS + alarmy CloudWatch (status / CPU EC2, CPU / wolne miejsce RDS) |

Środowiska wybiera się przez `envs/staging.tfvars` / `envs/production.tfvars`, zdalny stan przez `backend/*.s3.tfbackend.example`. Użycie i bramki jakości opisuje `infra/terraform/README.md`.

---

## 5. Backend — szczegółowy opis

### 5.1 Punkt wejścia: main.ts

`src/main.ts` to plik startowy. Tworzy aplikację NestJS, wywołuje `configureApp(app)` z `src/app.setup.ts`, a następnie:

1. `configureApp()` — **Helmet** (nagłówki bezpieczeństwa), **CORS** (dostęp z frontendu), globalny **ValidationPipe** (walidacja DTO) i **shutdown hooks** (czyste rozłączenie przy `SIGTERM`)
2. **Swagger** — dokumentacja API pod `/api/docs`
3. **Nasłuchuje** na porcie z `API_PORT` (domyślnie 4000)

Trzymanie przekrojowej konfiguracji w `configureApp()` pozwala testom e2e budować aplikację dokładnie tak jak produkcja (zob. [4.12](#412-bezpieczeństwo-helmet--cors)).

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
  controllers: [AppController], // Endpointy health (zob. 5.10)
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
- `auth-mode.ts` — `resolveAuthMode()`, `LOCAL_AUTH_TOKEN`, `LOCAL_DEMO_USER` (zob. „Tryb local” niżej)
- `auth.module.ts` — rejestruje Passport ze strategią `cognito-jwt` (tylko w trybie `cognito`)
- `auth.service.ts` — `syncUser()` — upsert (create or update) usera w bazie po zalogowaniu
- `auth.controller.ts` — `GET /auth/me` (zwraca dane usera), `DELETE /auth/account` (usuwa konto)
- `strategies/cognito-jwt.strategy.ts` — weryfikuje JWT, wyciąga `sub`, `email`, sync'uje usera
- `guards/jwt-auth.guard.ts` — sprawdza czy request ma valid JWT (lub `@Public()`); w trybie local sprawdza zamiast tego token lokalny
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

**Tryb local (`AUTH_MODE=local`)** — pozwala uruchomić cały stack bez AWS:

- `resolveAuthMode()` czyta `AUTH_MODE` (domyślnie `cognito`, albo `local`). Każda inna wartość rzuca błąd, a `local` razem z `NODE_ENV=production` rzuca `AUTH_MODE=local is not allowed when NODE_ENV=production` — API nie wystartuje.
- `AuthModule` rejestruje `CognitoJwtStrategy` przez fabrykę, która w trybie local zwraca `null`, więc ustawienia puli Cognito (`AWS_COGNITO_*`) nie są wymagane.
- `JwtAuthGuard.canActivate()` nadal respektuje `@Public()`. W pozostałych przypadkach w trybie local wymaga nagłówka `Authorization: Bearer local-dev-token` (brak lub inny token → `401`, tak jak na produkcji), wywołuje `AuthService.syncUser('local-demo-user', 'demo@assetfolio.local')` i ustawia `request.user = { sub, email, userId }`. Wszystko dalej (`@CurrentUser()`, sprawdzanie własności) działa bez zmian.
- Guard przy starcie loguje ostrzeżenie, że Cognito jest pominięte.

Token lokalny nie jest sekretem — to stała współdzielona z klientem (`apps/client/src/lib/authMode.ts`). Zabezpieczeniem jest to, że trybu nie da się włączyć w buildzie produkcyjnym.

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

**TLS do bazy** (`src/prisma/pool-config.ts`, `buildPoolConfig()`):

- Dla `DATABASE_URL` spoza RDS (np. lokalny Docker) pula dostaje tylko connection string.
- Dla Amazon RDS (host pasujący do `*.rds.amazonaws.com`) połączenie jest zawsze szyfrowane, a certyfikat serwera **weryfikowany** względem bundla CA AWS RDS czytanego z `DB_SSL_CA_PATH` (domyślnie `/etc/ssl/certs/rds-global-bundle.pem`, który obraz Dockera API pobiera przy buildzie). Parametry w stylu libpq (`sslmode`, `sslrootcert`, …) są usuwane z URL-a, żeby nie nadpisały tego obiektu `ssl`.
- Jeśli weryfikacja jest włączona, a pliku CA brakuje, start kończy się błędem z informacją, skąd pobrać bundle.
- `DB_SSL_REJECT_UNAUTHORIZED=false` to awaryjny przełącznik: TLS zostaje, ale certyfikat nie jest weryfikowany, a `PrismaService` loguje ostrzeżenie. Nie powinien zostać włączony na stałe, bo umożliwia atak man-in-the-middle.

Ta sama funkcja `buildPoolConfig()` jest używana przez skrypt seed (`prisma/seed.ts`).

### 5.5 Moduł cache: RedisModule

```typescript
@Global()       // ← Dostępny wszędzie
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
```

`RedisService` łączy się z Redis przy starcie aplikacji i zapewnia:

| Element | Opis |
|---------|------|
| `get<T>(key)` | Pobiera wartość z Redis, deserializuje JSON |
| `set<T>(key, data, ttlSeconds)` | Zapisuje wartość z automatycznym wygaśnięciem |
| `del(key)` | Usuwa klucz |
| `isConnected` (getter) | Czy klient jest aktualnie połączony — używane przez `get`/`set` i przez readiness check |
| `getClient()` | Surowy klient `ioredis` do zaawansowanych zastosowań |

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

### 5.10 Health checki: liveness i readiness

`AppController` udostępnia trzy publiczne endpointy (`@Public()`, bez tokena), opisane w Swaggerze pod tagiem `Health`:

| Metoda | URL | Odpowiedź | Cel |
|--------|-----|-----------|-----|
| `GET` | `/` | `200 { status: 'ok', timestamp }` | Zachowany dla kompatybilności wstecznej (to samo co liveness) |
| `GET` | `/health/live` | `200 { status: 'ok', timestamp }` | **Liveness** — proces działa i obsługuje HTTP. Używany przez Dockerowy `HEALTHCHECK` obrazu API |
| `GET` | `/health/ready` | `200` lub `503` z `{ status, timestamp, checks: { database, cache } }` | **Readiness** — czy API może obsługiwać prawdziwy ruch |

`AppService.getReadiness()` wykonuje `SELECT 1` przez Prismę. Jeśli baza nie odpowiada, `checks.database` ma wartość `'down'`, `status` to `'error'`, a kontroler rzuca `ServiceUnavailableException` (**503**) z raportem w treści. `checks.cache` raportuje stan Redisa (`RedisService.isConnected`), ale **nigdy** nie oblewa readiness: Redis to tylko cache, a API bez niego degraduje się łagodnie (zob. 5.5).

Przykładowa odpowiedź, gdy wszystko działa:

```json
{ "status": "ok", "timestamp": "2026-01-01T12:00:00.000Z", "checks": { "database": "up", "cache": "up" } }
```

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

`Asset.amount` ma typ `Decimal(18, 8)`, a `Asset` ma indeks na `portfolioId`.

**Dane demo** — `apps/api/prisma/seed.ts` (`pnpm --filter api db:seed`) robi upsert lokalnego użytkownika demo (`cognitoSub = 'local-demo-user'`, `demo@assetfolio.local`) i tworzy dwa przykładowe portfele („Long-term growth”, „Emergency fund”) z akcjami, kryptowalutami, gotówką i złotem — **tylko jeśli ten użytkownik nie ma jeszcze żadnych portfeli**. Skrypt jest idempotentny i nigdy nie nadpisuje danych utworzonych w UI.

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
pnpm prisma migrate dev --name add-watchlist  # Tworzy migrację SQL w prisma/migrations i ją stosuje
pnpm prisma generate                          # Regeneruje klienta TypeScript (migrate dev zwykle robi to sam)
```

Schemat jest wersjonowany migracjami (`apps/api/prisma/migrations/`); wdrożenia i `pnpm --filter api db:setup` stosują je przez `prisma migrate deploy`. Commituj wygenerowany folder migracji razem ze zmianą schematu. `pnpm prisma db push` nadal działa do jednorazowych eksperymentów, ale nie tworzy migracji, więc zmiana nigdy nie trafiłaby do innych środowisk.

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
| `src/app/login/page.tsx` | `/login` | Strona logowania (Cognito Authenticator albo „Kontynuuj jako użytkownik demo” w trybie local) |
| `src/app/layout.tsx` | — | Root layout (opakowuje wszystkie strony) |

Każda strona renderuje własny `<title>` (React 19 przenosi go do `<head>`), tłumaczony przez i18n — np. `pageTitleDashboard` = „Pulpit – AssetFolio”, `pageTitleLogin` = „Logowanie – AssetFolio”. Każda strona ma też dokładnie jeden landmark `<main id="main-content" tabIndex={-1}>` — cel skip linka (zob. [8.11](#811-dostępność-wcag-22-aa)).

### 8.2 Layout i providery

`layout.tsx` importuje `@/lib/auth-config` (konfiguracja Amplify, w trybie local nic nie robi) i opakowuje wszystkie strony w drzewo providerów:

```
<html lang="en">
  <body>
    <StoreProvider>                   ← Redux Store
      <AuthProvider>                  ← Stan autentykacji (Cognito lub sesja lokalna)
        <SettingsProvider>            ← Ustawienia (język, motyw, waluta...)
          <HtmlLang />                ← Synchronizuje <html lang> z wybranym językiem
          <NotificationProvider>      ← Snackbar/notyfikacje
            <AppRouterCacheProvider>  ← Cache MUI dla SSR
              <AppThemeProvider>      ← Motyw MUI (light/dark)
                <SkipLink />          ← „Przejdź do treści głównej” (pierwszy fokusowalny element)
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

Prawdziwy plik wywołuje `Amplify.configure()` tylko wtedy, gdy `AUTH_MODE` nie jest `local`, a wartości `AWS_COGNITO_*` są ustawione (w przeciwnym razie loguje w przeglądarce błąd o brakującej konfiguracji). Blok OAuth jest dodawany tylko, gdy ustawiono `AWS_COGNITO_DOMAIN`. Amplify jest konfigurowane z `{ ssr: true }`, więc tokeny trzymane są w ciasteczkach.

**Jak zmienne serwerowe trafiają do przeglądarki** — `next.config.ts` wczytuje root `.env` (albo `apps/client/.env.e2e`, gdy `E2E=true`) i mapuje go na wartości `NEXT_PUBLIC_*` wstawiane w czasie builda: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_AWS_COGNITO_*` (z `AWS_COGNITO_*`) oraz `NEXT_PUBLIC_AUTH_MODE` (z `AUTH_MODE`, domyślnie `cognito`). Zmiana `AUTH_MODE` wymaga więc restartu `next dev` / przebudowania klienta.

**Tryb local** (`src/lib/authMode.ts`):
- `IS_LOCAL_AUTH` — `true`, gdy `NEXT_PUBLIC_AUTH_MODE === 'local'`
- `LOCAL_AUTH_TOKEN` — `'local-dev-token'`, musi zgadzać się ze stałą w `apps/api/src/auth/auth-mode.ts`
- `localSession` — flaga „zalogowany” w `localStorage` (`assetfolio_local_session`), każdy dostęp opakowany w `try/catch`

**AuthContext** (`src/contexts/AuthContext.tsx`):
- `user` — obiekt zalogowanego użytkownika (lub `null`); w trybie local stały użytkownik demo, dopóki ustawiona jest flaga sesji lokalnej
- `isLoading` — czy trwa sprawdzanie sesji
- `signInLocal()` — tylko tryb local: ustawia flagę sesji i użytkownika demo (w trybie Cognito nic nie robi)
- `signOut()` — wylogowanie (`signOut()` z Amplify albo wyczyszczenie flagi sesji lokalnej)
- `refresh()` — odświeżenie sesji

**AuthGuard** (`src/components/AuthGuard.tsx`):
- Sprawdza czy użytkownik jest zalogowany
- Jeśli nie — redirect na `/login`
- Jeśli tak (lub strona publiczna) — renderuje `{children}`
- Strony publiczne: `/login`

**Strona logowania** (`src/app/login/page.tsx`):
- Tryb Cognito: używa `<Authenticator>` z `@aws-amplify/ui-react`; obsługuje Google OAuth (jeśli `AWS_COGNITO_DOMAIN` jest ustawiony)
- Tryb local: zamiast tego renderuje `LocalSignIn` — alert informacyjny, przycisk **„Kontynuuj jako użytkownik demo”** (w UI angielskim „Continue as demo user”) wywołujący `signInLocal()` i e-mail konta demo
- Po zalogowaniu redirect na `/`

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
| `useGetUsersQuery` | Query | `GET /users` | Lista użytkowników |
| `useGetAuthMeQuery` | Query | `GET /auth/me` | Bieżący użytkownik (`sub`, `email`, `userId`) |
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

**Automatyczne dodawanie tokena** — `prepareHeaders` w `baseQuery`:

```typescript
baseQuery: fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  prepareHeaders: async (headers) => {
    if (IS_LOCAL_AUTH) {
      // Tryb local: stały token akceptowany tylko przez API uruchomione z AUTH_MODE=local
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
| `ConfirmDialog` | `ConfirmDialog.tsx` | Generyczny dialog potwierdzenia usunięcia (`role="alertdialog"`, focus startuje na „Anuluj”) |

**Moduły niebędące komponentami, używane przez dashboard:**

| Plik | Zawartość |
|------|-----------|
| `assetTypeStyles.ts` | `TYPE_COLORS`, `TYPE_GRADIENTS`, `TYPE_LABEL_KEYS`, `CURRENCY_SYMBOLS`, `ASSET_TYPES` — bez importu d3 |
| `chartConstants.ts` | Helpery d3: `buildTooltipHtml`, `buildMetalGradients`, `datumAriaLabel`, `isActivationKey`, pozycjonowanie tooltipa; re-eksportuje `assetTypeStyles` |
| `src/lib/portfolioValuation.ts`, `src/lib/chartData.ts` | Czysta logika wyceny i danych wykresów (zob. 8.10) |

Stories (`*.stories.tsx`) istnieją obok `ConfirmDialog`, `AssetTable`, `PortfolioCard`, `PortfolioList` i widoków wykresów (`ChartViews.stories.tsx`).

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

Sam motyw buduje fabryka `createAppTheme(mode)` w `src/theme/createAppTheme.ts` (paleta, typografia, kształty, nadpisania komponentów). Trzymanie jej poza Reactem pozwala Storybookowi i testom tworzyć ten sam motyw. `AppThemeProvider` (`src/components/AppThemeProvider.tsx`) wyznacza tryb z ustawień i go nakłada:

- **Light mode** — jasne tło, ciemny tekst, primary color `#000959` (ciemnoniebieski)
- **Dark mode** — ciemne tło, jasny tekst, primary color `#d4af37` (złoty)
- **System** — automatycznie na podstawie preferencji systemu (`prefers-color-scheme`)

`AppThemeProvider` wstrzykuje też style globalne: obrazek tła strony (`light.jpg` / `dark.jpeg`) z `background-attachment: fixed`, widoczny obrys focusu dla elementów SVG `.chart-focusable` oraz regułę `prefers-reduced-motion: reduce`, która skraca wszystkie animacje i przejścia CSS do `0.01ms`.

### 8.10 Czysta logika widoku (src/lib)

Obliczenia, które wcześniej siedziały w komponentach, są w zwykłych modułach TypeScript bez zależności od Reacta, MUI czy D3, więc testuje się je bezpośrednio (`src/lib/__tests__/`):

| Moduł | Eksporty | Używany przez |
|-------|----------|---------------|
| `portfolioValuation.ts` | `quoteKey()`, `collectQuoteRequests()` (zdeduplikowana lista notowań do pobrania), `buildValuationRows()` (cena przeliczona na walutę wyświetlania, wartość, udział w portfelu i w całości), `sumValues()`, `percentOf()`, `formatAmount()` | `AllocationChart`, `DashboardAssetsTable`, `chartConstants` |
| `chartData.ts` | `aggregateChartData()` — grupuje wiersze po instrumencie (typ + symbol), więc to samo aktywo w kilku portfelach daje jeden wycinek / słupek; pomija wiersze bez dodatniej wartości | `AllocationChart` |
| `escapeHtml.ts` | `escapeHtml()` — escapuje `& < > " '`, zanim tekst użytkownika trafi do HTML (tooltipy D3) | `chartConstants` |
| `motion.ts` | `prefersReducedMotion()`, `motionDuration(ms)` | Przejścia wykresów D3 |
| `a11y.ts` | Obiekt stylu `visuallyHidden` (treść tylko dla czytników ekranu) | tabele, widoki wykresów, `PortfolioList` |
| `authMode.ts` | `IS_LOCAL_AUTH`, `LOCAL_AUTH_TOKEN`, `localSession` | autentykacja (zob. 8.3) |

### 8.11 Dostępność (WCAG 2.2 AA)

Dostępność jest zaimplementowana w kodzie i wymuszana testami (axe w Jeście, Cypressie i Storybooku — zob. [11](#11-testy)):

| Obszar | Implementacja |
|--------|---------------|
| Pomijanie bloków (2.4.1) | `SkipLink` (`src/components/a11y/SkipLink.tsx`) — pierwszy fokusowalny element, widoczny po fokusie, przeskakuje do `#main-content` |
| Landmarki | Jeden `<main id="main-content">` na stronę; sekcje dashboardu, np. `PortfolioList`, to `<section aria-labelledby=…>` |
| Język strony (3.1.1) | `HtmlLang` ustawia `document.documentElement.lang` przy każdej zmianie języka |
| Tytuł strony (2.4.2) | Przetłumaczony `<title>` na każdej stronie (`pageTitleDashboard`, `pageTitleLogin`) |
| Przyciski-ikony | Przyciski z samą ikoną mają przetłumaczony `aria-label` (np. przycisk ustawień, „usuń portfel: <nazwa>”) |
| Wykresy — klawiatura (2.1.1) | Wycinki / słupki są fokusowalne (`tabindex="0"`, `role="button"`, `aria-label`); Enter / Spacja działają jak kliknięcie; focus pokazuje tooltip |
| Widoczny focus (2.4.7) | Globalny obrys dla `.chart-focusable:focus-visible` |
| Potwierdzenia | `ConfirmDialog` używa `role="alertdialog"` z `aria-labelledby` / `aria-describedby`, początkowy focus na bezpiecznej akcji Anuluj |
| Ruch (2.3.3) | `prefers-reduced-motion`: globalna reguła CSS + `motionDuration()` dla przejść D3 |
| Użycie koloru (1.4.1) | Typ aktywa jest zawsze podany tekstem (kolumna tabeli, etykiety chipów typu „Akcje: 3”, `aria-label` wykresów), nie tylko kolorem |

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
import { MAIN_CONTENT_ID } from '@/components/a11y/SkipLink';
import { useTranslation } from '@/hooks/useTranslation';

export default function AnalyticsPage() {
  const { t } = useTranslation();

  return (
    <>
      <title>{t('pageTitleAnalytics')}</title>   {/* dodaj klucz do en.ts / pl.ts */}
      <DashboardAppBar />
      <Container component="main" id={MAIN_CONTENT_ID} tabIndex={-1} maxWidth="lg" sx={{ mt: 4, outline: 'none' }}>
        <Typography variant="h4" component="h1">{t('analytics')}</Typography>
        {/* Tutaj dodaj wykresy, tabele, etc. */}
      </Container>
    </>
  );
}
```

`<title>` i landmark `<main id={MAIN_CONTENT_ID}>` utrzymują stronę zgodną z konwencjami dostępności z [8.11](#811-dostępność-wcag-22-aa) — bez landmarku skip link nie ma celu.

**Krok 2** — Next.js automatycznie zarejestruje trasę `/analytics` (plikowy routing). Będzie ona automatycznie chroniona przez `AuthGuard`, bo w `PUBLIC_PATHS` jest tylko `/login`.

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
6. Czyste obliczenia umieszczaj w `src/lib/` (testowalne bez Reacta), stałe bez d3 w `assetTypeStyles.ts`
7. Przyciski z samą ikoną dostają `aria-label`, informacji nigdy nie przekazuj samym kolorem, tekst użytkownika escapuj przed każdym `.html()`
8. Dodaj story (`MojKomponent.stories.tsx` obok komponentu) — `test:storybook` automatycznie sprawdzi ją axe — i/lub test Jest w sąsiednim folderze `__tests__/`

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
2. `pnpm prisma migrate dev --name <zmiana>` — utwórz i zastosuj migrację (commituj `prisma/migrations/`)
3. `pnpm prisma generate` — regeneruj klienta (jeśli `migrate dev` tego nie zrobiło)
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

- **Node.js** 22 (wersja używana w CI i w obrazach Dockera). Root `package.json` nadal deklaruje `engines: >=18`, ale zainstalowane zależności wymagają więcej: Next.js 16.4 wymaga `>=20.9.0`, Prisma 7.10 wymaga `^20.19 || ^22.12 || >=24.0`.
- **pnpm** 9 (`corepack enable` albo `npm install -g pnpm@9`; repo przypina `pnpm@9.0.0` w `packageManager`)
- **Docker** z Compose v2 (`docker compose`)
- **Konto AWS nie jest potrzebne** do lokalnego developmentu (`AUTH_MODE=local`). Cognito jest potrzebne tylko do testowania prawdziwego logowania (zob. „Uruchomienie z Cognito” niżej).

### Szybki start (tryb local, bez AWS)

Poniższe komendy działają tak samo w bashu i w Windows PowerShell (`cp` to w PowerShellu alias `Copy-Item`).

```bash
# 1. Klonuj repozytorium
git clone <url> assetfolio
cd assetfolio

# 2. Zainstaluj zależności
pnpm install

# 3. Utwórz plik środowiskowy (.env.example ma już AUTH_MODE=local)
cp .env.example .env
# Przykładowy DATABASE_URL jest już zgodny z POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB.
# Opcjonalnie dodaj FINNHUB_API_KEY / COINGECKO_API_KEY / GOLDAPI_KEY, aby mieć ceny na żywo.

# 4. Uruchom PostgreSQL + Redis (gotowość pilnują ich healthchecki)
docker compose up -d

# 5. Zastosuj migracje, wygeneruj klienta Prisma i zasiej użytkownika demo + przykładowe portfele
pnpm --filter api db:setup

# 6. Uruchom API + klienta w trybie deweloperskim
pnpm dev
```

Następnie otwórz http://localhost:3000 i kliknij **„Kontynuuj jako użytkownik demo”** (w angielskim UI: „Continue as demo user”). Na dashboardzie widać przykładowe portfele z seeda.

`db:setup` = `prisma migrate deploy && prisma generate && pnpm db:seed`. Można go uruchamiać wielokrotnie: zastosowane migracje są pomijane, a seed nic nie robi, gdy użytkownik demo ma już portfele. Kroki są też dostępne osobno: `pnpm --filter api db:migrate`, `pnpm --filter api db:seed`.

Ceny pochodzą z zewnętrznych API. Aplikacja działa bez żadnych kluczy, ale akcje potrzebują `FINNHUB_API_KEY`, a metale `GOLDAPI_KEY`, żeby pokazać cenę; CoinGecko działa bez klucza (wolniej), a API kursów walut nie wymaga klucza (zob. [12](#12-zmienne-środowiskowe)).

> `pnpm dev` uruchamia przez Turborepo skrypty `dev` obu aplikacji: `nest start --watch` dla API (przeładowanie po zmianie plików) i `next dev` dla klienta. Osobno: `pnpm --filter api dev` i `pnpm --filter client dev` w dwóch terminalach.

**Aplikacja będzie dostępna pod:**

| Serwis | URL |
|--------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/api/docs |
| Health (liveness / readiness) | http://localhost:4000/health/live, http://localhost:4000/health/ready |
| pgAdmin (`--profile tools`) | http://localhost:5050 |
| DynamoDB Admin (`--profile tools`) | http://localhost:8001 |

### Uruchomienie z Cognito

1. Utwórz Cognito User Pool i app client bez sekretu (albo użyj modułu `cognito` z `infra/terraform`).
2. W `.env` ustaw `AUTH_MODE=cognito` i uzupełnij `AWS_COGNITO_REGION`, `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID` (oraz `AWS_COGNITO_DOMAIN` dla logowania Google przez Hosted UI).
3. Zrestartuj obie aplikacje — `AUTH_MODE` jest czytane przez API przy starcie i wstawiane do klienta przez `next.config.ts`.

Użytkownicy zalogowani przez Cognito są odrębni od lokalnego użytkownika demo (inny `cognitoSub`), więc nie widzą danych z seeda.

---

## 11. Testy

Przegląd narzędzi: [4.14](#414-narzędzia-testowe-jest-testing-library-cypress-storybook--vitest). Wszystkie poniższe zestawy działają też w CI (zob. [4.15](#415-cicd-gitlab-ci-i-bramki-bezpieczeństwa)). Żaden nie potrzebuje działającej bazy, Redisa, AWS ani zewnętrznych API cenowych.

| Zestaw | Komenda (z roota repo) |
|--------|------------------------|
| Testy jednostkowe API | `pnpm --filter api test` |
| E2E HTTP API | `pnpm --filter api test:e2e` |
| Testy jednostkowe / komponentów klienta | `pnpm --filter client test` |
| E2E klienta (Cypress) | `pnpm --filter client test:e2e` |
| Stories Storybooka + axe (Vitest w trybie przeglądarki) | `pnpm --filter client test:storybook` |

### Testy jednostkowe backendu (Jest)

Testy jednostkowe API leżą obok kodu (`apps/api/src/**/*.spec.ts`).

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
| `app.controller.spec.ts` | Endpointy health |
| `portfolios.service.spec.ts`, `portfolios.controller.spec.ts` | CRUD, weryfikacja własności |
| `users.service.spec.ts`, `users.controller.spec.ts` | CRUD użytkowników |
| `auth.service.spec.ts` | Synchronizacja użytkownika |
| `auth-mode.spec.ts` | Parsowanie `AUTH_MODE`, odrzucenie `local` na produkcji |
| `pool-config.spec.ts` | Wykrywanie RDS, weryfikacja CA, przełącznik awaryjny, usuwanie parametrów ssl z URL-a |

### E2E HTTP backendu (Jest + Supertest)

`apps/api/test/` uruchamia prawdziwy `AppModule` z `configureApp()` (ten sam helmet / CORS / walidacja co na produkcji) i zastępuje `PrismaService` oraz `RedisService` mockami w pamięci:

- `app.e2e-spec.ts` — endpointy health (w tym **503** z `/health/ready`, gdy sprawdzenie bazy zawodzi), 401 dla brakujących / zniekształconych tokenów, nagłówki bezpieczeństwa, CORS ograniczony do skonfigurowanego originu, 404 dla nieznanych tras. Wymusza `AUTH_MODE=cognito`, więc lokalny `.env` developera nie zmienia wyniku.
- `local-auth.e2e-spec.ts` — `AUTH_MODE=local` z usuniętymi wszystkimi zmiennymi `AWS_COGNITO_*`: żądania bez tokena lokalnego są nadal odrzucane, token lokalny uwierzytelnia użytkownika demo, a dane są ograniczone do tego użytkownika.

```bash
pnpm --filter api test:e2e
```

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

### Testy jednostkowe i komponentów frontendu (Jest + Testing Library + jest-axe)

Konfiguracja: `apps/client/jest.config.ts` (jsdom, alias `@/`, `d3` zmapowane na bundle UMD, obrazki / CSS zmockowane). Testy leżą w folderach `__tests__/` obok kodu; `src/test/render.tsx` (`renderWithProviders()` — opakowuje komponent w `SettingsProvider` i `ThemeProvider` MUI) oraz `src/test/fixtures.ts` (przykładowe dane) to wspólne helpery.

```bash
pnpm --filter client test        # wszystkie testy
pnpm --filter client test:cov    # z pokryciem
```

| Obszar | Pliki |
|--------|-------|
| Czysta logika | `lib/__tests__/portfolioValuation.test.ts`, `lib/__tests__/chartData.test.ts`, `dashboard/__tests__/chartConstants.test.ts` (w tym `escapeHtml` i escapowanie tooltipów) |
| Komponenty (ze sprawdzeniem axe przez `jest-axe`) | `ConfirmDialog.test.tsx`, `AssetTable.test.tsx`, `PortfolioCard.test.tsx` |
| Konteksty / hooki | `AuthContext.local.test.tsx` (lokalne logowanie / wylogowanie), `useTranslation.test.tsx` (polskie formy liczby mnogiej, zgodność kluczy słowników) |
| Stałe | `constants/__tests__/assetTypes.test.ts` |

### E2E frontendu (Cypress)

Lokalizacja: `apps/client/cypress/` — specy w `e2e/` (`auth`, `dashboard`, `portfolios`, `assets`, `settings`).

- **Hermetyczny build** — `pnpm --filter client test:e2e` buduje klienta z `E2E=true` (czyta fałszywy, commitowany `apps/client/.env.e2e` zamiast twojego `.env`, wynik w `.next-e2e`), uruchamia go na porcie **3100** i odpala `cypress run` przez `start-server-and-test`.
- **Bez backendu** — `support/apiMock.ts` stubuje każdą trasę API przez `cy.intercept` z **stanowym magazynem w pamięci**: mutacje zmieniają magazyn, więc późniejsze GET-y i refetche RTK Query widzą te same dane, co zwróciłby prawdziwy backend. Trasy mają aliasy (np. `cy.wait('@createPortfolio')`).
- **Bez Cognito** — `support/auth.ts` (`cy.login()`) zapisuje poprawnie zbudowane, niewygasłe fałszywe JWT do ciasteczek czytanych przez Amplify (`ssr: true`). Amplify po stronie klienta tylko dekoduje tokeny, a API jest zastąpione stubem, więc prawdziwe logowanie nie jest potrzebne. Build E2E używa `AUTH_MODE=cognito`, więc testowana jest prawdziwa ścieżka kodu Cognito.
- **Dostępność** — `cy.checkPageA11y()` uruchamia `cypress-axe` z tagami WCAG 2.0 / 2.1 / 2.2 A i AA; naruszenia są też wypisywane jako tabela w terminalu. Zewnętrzny markup Amplify Authenticator jest wykluczony.
- **Ograniczony ruch** — przed każdym testem Chromium emuluje `prefers-reduced-motion: reduce` (przez protokół DevTools), więc axe nigdy nie mierzy kontrastu w trakcie animacji, a ścieżka reduced motion jest testowana.

```bash
pnpm --filter client test:e2e    # build + uruchomienie headless
pnpm --filter client e2e:dev     # serwer dev na :3100 z konfiguracją E2E, potem w drugim terminalu:
pnpm --filter client cy:open     # interaktywny runner
```

### Storybook i testy stories (Storybook 10 + Vitest)

- Konfiguracja w `apps/client/.storybook/` (`@storybook/nextjs-vite`, addony `docs`, `a11y`, `vitest`); stories to `*.stories.tsx` obok komponentów oraz `src/stories/Introduction.mdx`.
- `preview.tsx` ustawia `parameters.a11y.test = 'error'`, więc każde naruszenie axe WCAG A/AA oblewa story.
- `pnpm --filter client test:storybook` uruchamia `vitest run --project=storybook` (`vitest.config.ts`): każda story jest renderowana w headless **Chromium przez Playwright**, wykonywana jest jej funkcja `play` (np. aktywacja elementu wykresu klawiaturą w `ChartViews.stories.tsx`), a axe sprawdza wynik. Chromium Playwrighta musi być zainstalowane lokalnie (`pnpm --filter client exec playwright install chromium`); CI używa oficjalnego obrazu Playwright.

```bash
pnpm --filter client storybook          # serwer dev pod http://localhost:6006
pnpm --filter client build-storybook    # statyczny build w storybook-static/ (publikowany na GitLab Pages)
pnpm --filter client test:storybook     # stories jako testy w przeglądarce + axe
```

---

## 12. Zmienne środowiskowe

Wszystkie zmienne definiujesz w pliku `.env` w **roocie monorepo**:

| Zmienna | Wymagana | Opis |
|---------|----------|------|
| `POSTGRES_USER` | Tak | Użytkownik PostgreSQL |
| `POSTGRES_PASSWORD` | Tak | Hasło PostgreSQL |
| `POSTGRES_DB` | Tak | Nazwa bazy danych |
| `DATABASE_URL` | Tak | Connection string: `postgresql://USER:PASS@localhost:5432/DB?schema=public` |
| `DB_SSL_CA_PATH` | Nie | Bundle CA do weryfikacji certyfikatów Amazon RDS (domyślnie `/etc/ssl/certs/rds-global-bundle.pem`, obecny w obrazie API; ustaw przy lokalnym łączeniu z RDS) |
| `DB_SSL_REJECT_UNAUTHORIZED` | Nie | `false` = przełącznik awaryjny: TLS do RDS zostaje, ale bez weryfikacji certyfikatu (loguje ostrzeżenie; nigdy nie zostawiaj włączonego) |
| `API_PORT` | Nie | Port API (domyślnie: 4000) |
| `CORS_ORIGIN` | Nie | Dozwolony origin (domyślnie: `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | Nie | URL API dla frontu (domyślnie: `http://localhost:4000`) |
| `NEXT_PUBLIC_APP_URL` | Nie | Publiczny URL klienta, używany do adresów przekierowań OAuth przy renderowaniu po stronie serwera (domyślnie: `http://localhost:3000`) |
| `AUTH_MODE` | Nie | `cognito` (domyślnie) lub `local`. `local` = development bez AWS, jeden użytkownik demo; API odmawia startu z tą wartością przy `NODE_ENV=production`. `.env.example` ustawia `local` |
| `AWS_COGNITO_REGION` | Jeśli `AUTH_MODE=cognito` | Region Cognito (np. `eu-central-1`) |
| `AWS_COGNITO_USER_POOL_ID` | Jeśli `AUTH_MODE=cognito` | ID User Pool |
| `AWS_COGNITO_CLIENT_ID` | Jeśli `AUTH_MODE=cognito` | ID App Client |
| `AWS_COGNITO_DOMAIN` | Nie | Domena Hosted UI (potrzebna dla Google OAuth) |
| `REDIS_HOST` | Nie | Host Redis (domyślnie: `localhost`) |
| `REDIS_PORT` | Nie | Port Redis (domyślnie: `6379`) |
| `FINNHUB_API_KEY` | Tak* | Klucz API Finnhub (akcje) |
| `COINGECKO_API_KEY` | Nie | Demo key CoinGecko (krypto; działa bez, ale wolniej) |
| `GOLDAPI_KEY` | Nie | Klucz GoldAPI.io (metale; bez klucza — metale bez cen) |
| `PGADMIN_DEFAULT_EMAIL` | Nie | Login do pgAdmin (tylko `--profile tools`) |
| `PGADMIN_DEFAULT_PASSWORD` | Nie | Hasło do pgAdmin (tylko `--profile tools`) |

*\* — bez tego klucza akcje nie będą pokazywać cen*

`NODE_ENV` nie jest ustawiane w `.env`: oba obrazy Dockera ustawiają `NODE_ENV=production`, a w obrazie API właśnie to sprawia, że `AUTH_MODE=local` kończy się błędem przy starcie. Klient czyta root `.env` przez `next.config.ts`; build E2E Cypressa używa zamiast tego `apps/client/.env.e2e`.

---

## 13. Przydatne komendy

### Root monorepo

```bash
pnpm dev              # Uruchom API + Client w dev mode (Turborepo)
pnpm build            # Zbuduj wszystko
pnpm lint             # Sprawdź linter
pnpm check-types      # Sprawdzenie typów TypeScript (turbo run check-types)
pnpm format           # Formatuj kod (Prettier)
```

### Backend (apps/api)

```bash
pnpm dev              # NestJS z watch mode (nest start --watch)
pnpm start:dev        # To samo co dev
pnpm start:debug      # Watch mode + inspektor Node
pnpm build            # Zbuduj do dist/
pnpm start:prod       # Uruchom produkcyjnie (z dist/)
pnpm test             # Testy jednostkowe
pnpm test:cov         # Testy z pokryciem kodu
pnpm test:e2e         # Testy e2e HTTP (test/*.e2e-spec.ts)

# Baza danych
pnpm db:setup                 # migrate deploy + generate + seed demo (idempotentne)
pnpm db:migrate               # Zastosuj oczekujące migracje (prisma migrate deploy)
pnpm db:seed                  # Zasiej lokalnego użytkownika demo i przykładowe portfele

# Prisma
pnpm prisma generate          # Generuj klienta TypeScript
pnpm prisma migrate dev       # Utwórz i zastosuj nową migrację
pnpm prisma db push           # Wypchnij schemat bez migracji (tylko jednorazowe eksperymenty)
pnpm prisma studio            # Otwórz GUI do przeglądania bazy
```

Z roota repo te same skrypty uruchamia się przez `pnpm --filter api <skrypt>`.

### Frontend (apps/client)

```bash
pnpm dev              # Next.js dev mode
pnpm build            # Zbuduj do .next/
pnpm start            # Uruchom produkcyjnie
pnpm lint             # ESLint
pnpm check-types      # tsc --noEmit
pnpm test             # Testy jednostkowe / komponentów (Jest)
pnpm test:cov         # Jest z pokryciem
pnpm test:e2e         # Cypress E2E (build E2E na :3100 + cypress run)
pnpm cy:open          # Interaktywny runner Cypressa (wymaga działającego `pnpm e2e:dev`)
pnpm storybook        # Storybook na :6006
pnpm build-storybook  # Statyczny build Storybooka
pnpm test:storybook   # Stories jako testy w przeglądarce + axe (Vitest + Playwright)
```

### Docker

```bash
docker compose up -d                    # Uruchom PostgreSQL + Redis
docker compose --profile tools up -d    # + pgAdmin, DynamoDB Local, DynamoDB Admin
docker compose down                     # Zatrzymaj kontenery
docker compose down -v                  # Zatrzymaj + usuń dane (volumes!)
docker compose ps                       # Status kontenerów (wraz z health)
docker compose logs redis               # Logi Redis
docker compose logs -f postgres         # Logi PostgreSQL (follow)
docker exec -it assetfolio-redis redis-cli  # Wejdź do Redis CLI
docker exec -it assetfolio-postgres psql -U user -d dbat  # Wejdź do PostgreSQL (wartości z .env.example)
```

### Health checki

```bash
curl http://localhost:4000/health/live    # 200, dopóki proces działa
curl http://localhost:4000/health/ready   # 200 albo 503, gdy baza jest nieosiągalna
```

W Windows PowerShell 5.1 `curl` to alias `Invoke-WebRequest`; użyj `curl.exe` (dostępny w Windows 10+) albo `Invoke-RestMethod http://localhost:4000/health/ready`.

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

> **Powodzenia w rozwijaniu Assetfolio!** Jeśli masz pytania, sprawdź Swagger (`/api/docs`), testy i stories Storybooka (to świetna dokumentacja przez przykład), lub przeczytaj ten poradnik ponownie.
