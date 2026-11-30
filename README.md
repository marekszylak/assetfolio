# Assetfolio

[![CI](https://github.com/marekszylak/assetfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/marekszylak/assetfolio/actions/workflows/ci.yml)
[![GitLab pipeline](https://gitlab.com/marek.szylak/assetfolio/badges/master/pipeline.svg)](https://gitlab.com/marek.szylak/assetfolio/-/pipelines)

Portfolio and asset management application. Users sign in (email or Google via AWS Cognito), create portfolios, add assets (stocks, crypto, cash, precious metals), see live prices and explore their allocation in accessible D3 charts – in English or Polish, light or dark theme.

**Runs locally in three commands without any AWS account** (local demo sign-in, seeded data) – see [Quick start](#quick-start).

## Highlights

- **Full-stack TypeScript monorepo** (Turborepo + pnpm): Next.js 16 / React 19 client and NestJS 11 API.
- **Accessibility built in (WCAG 2.2 AA)** – keyboard-operable D3 charts, labelled controls, skip link, `<html lang>` sync, reduced-motion support; enforced by axe at three levels: unit tests, every Storybook story, and Cypress page scans.
- **Testing pyramid** – 47 client unit tests (incl. jest-axe), 82 API unit + 15 HTTP e2e tests, 15 Storybook stories tested in a real browser, 29 hermetic Cypress E2E tests (stateful API stub, fake Cognito session).
- **Security gates in CI** – Gitleaks, Semgrep, Trivy (lockfile + images), Checkov; findings were fixed, not suppressed (XSS in chart tooltips, unverified TLS to RDS, critical/high CVEs).
- **Resilient pricing layer** – Redis stale-while-revalidate cache, sliding-window rate limiter, graceful degradation when Redis is down.
- **Production delivery** – multi-stage non-root Docker images with healthchecks, the same CI/CD pipeline on GitLab CI and GitHub Actions with a scan stage before deploy, Storybook on GitLab / GitHub Pages, AWS infrastructure in Terraform.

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
| Monorepo | Turborepo, pnpm workspaces |
| Client | Next.js 16.4 (App Router), React 19, MUI 7, Redux Toolkit Query, D3.js, AWS Amplify |
| API | NestJS 11.2, Prisma 7.10, PostgreSQL 16, Passport JWT (Cognito), class-validator, Swagger, Helmet |
| Cache / pricing | Redis 7 (ioredis), stale-while-revalidate, rate limiting |
| Testing | Jest, Testing Library, jest-axe, Supertest, Cypress + cypress-axe, Vitest + Playwright (Storybook) |
| Tooling | Storybook 10 (a11y addon), ESLint, Prettier |
| DevOps & security | Docker, Docker Compose, GitLab CI/CD, GitHub Actions, Terraform (AWS), Checkov, Trivy, Semgrep, Gitleaks |

## Project Structure

```
assetfolio/
├── apps/
│   ├── api/                 # NestJS REST API (+ test/ e2e)
│   └── client/              # Next.js frontend
│       ├── .storybook/      # Storybook config (theme + i18n toolbar)
│       └── cypress/         # E2E specs, API stub, fake Cognito session
├── packages/                # ESLint / tsconfig presets for future shared packages
├── infra/terraform/         # AWS: VPC, EC2, RDS, Cognito, CloudWatch
├── docs/                    # Developer guide + deployment guide (EN / PL)
└── docker-compose*.yml      # Local services / production stacks
```

## Quick start

Prerequisites: Node.js 22, pnpm 9 (`corepack enable`), Docker Desktop. **No AWS account needed.**

```bash
pnpm install
cp .env.example .env              # AUTH_MODE=local is preset; optionally add pricing API keys
docker compose up -d              # only PostgreSQL + Redis
pnpm --filter api db:setup        # migrations + Prisma client + demo portfolios
pnpm dev                          # API :4000 + client :3000
```

Open http://localhost:3000 and click **Continue as demo user**.

- `AUTH_MODE=local` replaces Cognito with one demo account (`demo@assetfolio.local`). The API refuses this mode when `NODE_ENV=production`. Set `AUTH_MODE=cognito` plus the `AWS_COGNITO_*` variables to use real Cognito (email + Google).
- Live prices need the free API keys below; without them assets are shown with a price of 0 – everything else works.
- Optional tools: `docker compose --profile tools up -d` adds pgAdmin (:5050) and DynamoDB Local (:8000 / admin :8001).
- API docs: http://localhost:4000/api/docs · health: `/health/live`, `/health/ready`.

<details>
<summary>Environment variables</summary>

- `AUTH_MODE` – `local` (development) or `cognito` (default)
- `POSTGRES_*`, `PGADMIN_*` – PostgreSQL and pgAdmin
- `DATABASE_URL` – Prisma connection string
- `API_PORT`, `CORS_ORIGIN` – API settings
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` – client URLs
- `AWS_COGNITO_*` – Cognito User Pool, only for `AUTH_MODE=cognito` (see `terraform output`)
- `REDIS_HOST`, `REDIS_PORT` – Redis connection (default `localhost:6379`)
- `FINNHUB_API_KEY` – free key from [finnhub.io](https://finnhub.io) (stocks)
- `COINGECKO_API_KEY` – free demo key from [coingecko.com](https://www.coingecko.com/en/api) (crypto)
- `GOLDAPI_KEY` – *(optional)* free key from [goldapi.io](https://www.goldapi.io) (metals)

</details>

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run API (watch) + client in dev mode |
| `pnpm build` / `pnpm lint` | Build / lint all packages |
| `pnpm --filter api db:setup` / `db:seed` | Migrate + generate + seed / seed only (idempotent) |
| `pnpm --filter client test` | Client unit + accessibility tests (Jest, jest-axe) |
| `pnpm --filter client test:storybook` | Every story in Chromium with an axe WCAG gate |
| `pnpm --filter client test:e2e` | Production build + Cypress E2E suite (headless) |
| `pnpm --filter client cy:open` | Cypress interactive runner (start `e2e:dev` first) |
| `pnpm --filter client storybook` | Storybook on http://localhost:6006 |
| `pnpm --filter api test` / `test:e2e` | API unit tests / HTTP-level e2e tests |

## Documentation

| Document | Content |
| --- | --- |
| [apps/api/README.md](apps/api/README.md) | API endpoints, auth modes, caching architecture |
| [apps/client/README.md](apps/client/README.md) | Front-end features, testing layers, structure |
| [infra/terraform/README.md](infra/terraform/README.md) | AWS infrastructure as code |
| [docs/GUIDE.md](docs/GUIDE.md) · [docs/PORADNIK.md](docs/PORADNIK.md) | In-depth developer guide (EN / PL) |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/WDROZENIE.md](docs/WDROZENIE.md) | Step-by-step AWS deployment and CI/CD (EN / PL) |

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
| `security:sast` | Semgrep (TypeScript, Node, React, Next.js, JWT, Dockerfile rules) | Fails on WARNING+; GitLab SAST report / GitHub code scanning (SARIF) |
| `security:dependencies` | Trivy | Fails on fixable HIGH/CRITICAL CVEs in `pnpm-lock.yaml` and Dockerfile misconfigurations |
| `security:images` | Trivy | Scans the exact images before deploy; fails on fixable HIGH/CRITICAL |
| `infra:checkov` | Checkov | Terraform policies; documented inline skips only |

Application-level controls: Cognito JWT verification (RS256, issuer / audience, ID tokens only), local auth mode blocked in production, Helmet, strict CORS, whitelist validation, per-user ownership checks, escaped D3 tooltips (XSS), TLS to RDS verified against the AWS CA bundle, non-root containers.
Transitive CVE fixes that upstream packages have not shipped yet are pinned in `pnpm.overrides`.

## Infrastructure & delivery

- **Docker** – multi-stage images, non-root users, `HEALTHCHECK`s; Compose stacks wait for healthy dependencies.
- **CI/CD on two platforms** – GitLab is the primary remote ([`.gitlab-ci.yml`](.gitlab-ci.yml)); every commit is push-mirrored to GitHub, where [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs the same jobs with the same pinned tool versions and gates: lint & type-check, unit / API e2e / Cypress / Storybook a11y tests with coverage, security scans (see above), Terraform `fmt` + `validate` + Checkov, Storybook published to Pages, images pushed to the platform registry (GitLab Container Registry / GHCR), production deploy behind a manual approval with `docker compose up --wait`.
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
