# Assetfolio

Portfolio and asset management application. Users sign in (email or Google via AWS Cognito), create portfolios, add assets (stocks, crypto, cash, precious metals), see live prices and explore their allocation in accessible D3 charts – in English or Polish, light or dark theme.

## Highlights

- **Full-stack TypeScript monorepo** (Turborepo + pnpm): Next.js 16 / React 19 client and NestJS 11 API sharing tooling.
- **Accessibility built in (WCAG 2.2 AA)** – keyboard-operable D3 charts, labelled controls, skip link, `<html lang>` sync, reduced-motion support; enforced by axe in unit, Storybook and Cypress tests.
- **Testing pyramid** – Jest + Testing Library + jest-axe (client), Jest + Supertest (API), Cypress E2E with a stateful API stub and a fake Cognito session, Storybook interaction tests.
- **Resilient pricing layer** – Redis stale-while-revalidate cache, sliding-window rate limiter, graceful degradation when Redis is down.
- **Production delivery** – multi-stage non-root Docker images with healthchecks, GitLab CI/CD, Storybook on GitLab Pages, AWS infrastructure in Terraform validated by Checkov.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    ui[Next.js client<br/>MUI · RTK Query · D3]
  end
  ui -- "Amplify (SRP / Google OAuth)" --> cognito[AWS Cognito]
  ui -- "REST + ID token" --> api[NestJS API]
  api -- "JWKS verify" --> cognito
  api --> pg[(PostgreSQL<br/>Prisma)]
  api --> redis[(Redis<br/>SWR cache)]
  api --> ext[Finnhub · CoinGecko ·<br/>ExchangeRate · GoldAPI]
```

## Tech Stack

| Area | Technologies |
| --- | --- |
| Monorepo | Turborepo, pnpm workspaces, shared ESLint / TS configs |
| Client | Next.js 16 (App Router), React 19, MUI 7, Redux Toolkit Query, D3.js, AWS Amplify |
| API | NestJS 11, Prisma 7, PostgreSQL 16, Passport JWT (Cognito), class-validator, Swagger, Helmet |
| Cache / pricing | Redis 7 (ioredis), stale-while-revalidate, rate limiting |
| Testing | Jest, Testing Library, jest-axe, Supertest, Cypress + cypress-axe, Vitest + Playwright (Storybook) |
| Tooling | Storybook 10 (a11y addon), ESLint, Prettier |
| DevOps & security | Docker, Docker Compose, GitLab CI/CD, Terraform (AWS), Checkov, Trivy, Semgrep, Gitleaks |

## Project Structure

```
assetfolio/
├── apps/
│   ├── api/                 # NestJS REST API (+ test/ e2e)
│   └── client/              # Next.js frontend
│       ├── .storybook/      # Storybook config (theme + i18n toolbar)
│       └── cypress/         # E2E specs, API stub, fake Cognito session
├── packages/
│   ├── eslint-config/       # Shared ESLint configs
│   └── typescript-config/   # Shared tsconfigs
├── infra/terraform/         # AWS: VPC, EC2, RDS, Cognito, CloudWatch
├── docs/                    # Deployment guides
└── docker-compose*.yml      # Local services / production stacks
```

## Quick Start

Prerequisites: Node.js ≥ 18 (22 recommended), pnpm 9, Docker.

```bash
pnpm install
cp .env.example .env            # fill in Cognito + pricing API keys
docker compose up -d            # PostgreSQL, Redis, pgAdmin, DynamoDB Local
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma generate
pnpm dev
```

- Client: http://localhost:3000
- API: http://localhost:4000 · Swagger: http://localhost:4000/api/docs
- Health: `GET /health/live` (liveness), `GET /health/ready` (readiness – 503 when the DB is down)

<details>
<summary>Environment variables</summary>

- `POSTGRES_*`, `PGADMIN_*` – PostgreSQL and pgAdmin
- `DATABASE_URL` – Prisma connection string
- `API_PORT`, `CORS_ORIGIN` – API settings
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` – client URLs
- `AWS_COGNITO_*` – Cognito User Pool (see `terraform output`)
- `REDIS_HOST`, `REDIS_PORT` – Redis connection (default `localhost:6379`)
- `FINNHUB_API_KEY` – free key from [finnhub.io](https://finnhub.io) (stocks)
- `COINGECKO_API_KEY` – free demo key from [coingecko.com](https://www.coingecko.com/en/api) (crypto)
- `GOLDAPI_KEY` – *(optional)* free key from [goldapi.io](https://www.goldapi.io) (metals)

</details>

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run API + client in dev mode |
| `pnpm build` / `pnpm lint` | Build / lint all packages |
| `pnpm --filter client test` | Client unit + accessibility tests (Jest, jest-axe) |
| `pnpm --filter client test:e2e` | Production build + Cypress E2E suite (headless) |
| `pnpm --filter client cy:open` | Cypress interactive runner (start `e2e:dev` first) |
| `pnpm --filter client storybook` | Storybook on http://localhost:6006 |
| `pnpm --filter api test` / `test:e2e` | API unit tests / HTTP-level e2e tests |

## Testing strategy

| Layer | Tooling | What it covers |
| --- | --- | --- |
| Unit (client) | Jest, Testing Library, jest-axe | Portfolio valuation maths, chart aggregation, i18n plurals, XSS escaping, components + axe |
| Unit (API) | Jest | Services, controllers, pricing providers, cache, rate limiter, health checks |
| API e2e | Jest + Supertest | Real Nest app (guards, pipes, Helmet, CORS) with in-memory DB / Redis doubles |
| Component | Storybook 10 + Vitest (Playwright) | Every story rendered in Chromium, `play` interaction tests, axe WCAG A/AA gate (`pnpm --filter client test:storybook`) |
| End-to-end | Cypress + cypress-axe + Testing Library | Auth redirect, portfolio & asset CRUD, optimistic rollback, settings, keyboard chart access, WCAG scans |

The Cypress suite is hermetic: `cy.mockApi()` stubs the REST API with a stateful in-memory backend and `cy.login()` seeds a Cognito session (Amplify only decodes tokens client-side; signatures are verified by the API). No cloud resources are needed in CI.

## Accessibility

Target: **WCAG 2.2 level AA**.

- Semantic landmarks and heading hierarchy, skip link, page titles per route, `<html lang>` follows the UI language.
- Every icon-only button has a contextual accessible name (e.g. *“Delete: AAPL (Long-term growth)”*).
- D3 charts are labelled groups; every slice / bar is focusable, announces value and share, and activates with Enter / Space.
- Asset types are named in text, never by colour alone; contrast checked by axe.
- Destructive confirmations use `alertdialog` and focus *Cancel* first.
- `prefers-reduced-motion` disables CSS and D3 animations.

## Security

| Gate (CI job) | Tool | Policy |
| --- | --- | --- |
| `security:secrets` | Gitleaks | Whole git history; reviewed false positives in `.gitleaksignore` |
| `security:sast` | Semgrep (TypeScript, Node, React, Next.js, JWT, Dockerfile rules) | Fails on WARNING+; GitLab SAST report |
| `security:dependencies` | Trivy | Fails on fixable HIGH/CRITICAL CVEs in `pnpm-lock.yaml` and Dockerfile misconfigurations |
| `security:images` | Trivy | Scans the exact images before deploy; fails on fixable HIGH/CRITICAL |
| `infra:checkov` | Checkov | Terraform policies; documented inline skips only |

Application-level controls: Cognito JWT verification (RS256, issuer / audience, ID tokens only), Helmet, strict CORS, whitelist validation, per-user ownership checks, escaped D3 tooltips (XSS), TLS to RDS verified against the AWS CA bundle, non-root containers.
Transitive CVE fixes that upstream packages have not shipped yet are pinned in `pnpm.overrides`.

## Infrastructure & delivery

- **Docker** – multi-stage images, non-root users, `HEALTHCHECK`s; Compose stacks wait for healthy dependencies.
- **GitLab CI/CD** – lint & type-check, unit / API e2e / Cypress / Storybook a11y tests with coverage, security scans (see above), Terraform `fmt` + `validate` + Checkov, Storybook published to GitLab Pages, images pushed to the registry, manual production deploy with `docker compose up --wait`.
- **Terraform** – see [`infra/terraform`](infra/terraform/README.md): VPC with private DB subnets, EC2 (IMDSv2, SSM), RDS (encrypted, TLS-only, Secrets Manager password), Cognito, CloudWatch alarms.

## Pricing API Limits & Cache Strategy

| API | Free Tier Limit | Cache (Soft / Hard TTL) |
| --- | --- | --- |
| Finnhub (stocks) | 60 req/min | 15 min / 30 min |
| CoinGecko (crypto) | ~30 req/min | 10 min / 20 min |
| Open ExchangeRate (forex) | 1 500 req/month | 24 h / 48 h |
| GoldAPI.io (metals) | 100 req/month | 48 h / 7 days |

Stale data is returned immediately while a background refresh happens, so users never wait for slow third-party APIs.

## Roadmap

- Historical prices / performance over time (DynamoDB)
- Contract tests between client and API (OpenAPI-generated types)
- Container orchestration (ECS Fargate) once traffic justifies more than one host

## License

Private / UNLICENSED
