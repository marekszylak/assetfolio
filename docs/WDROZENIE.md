# Assetfolio — Poradnik Wdrożeniowy

> Kompletny przewodnik krok po kroku: od konteneryzacji Docker po Kubernetes na AWS.
> Cel: utrzymać koszt na poziomie **0–2 USD/miesiąc** (AWS Free Tier, 12 miesięcy).

**Kolejność wdrożenia aplikacji na serwer (ścieżka liniowa):** fazy **1 → 2 → 3 (RDS) → 4 (GitLab: pierwszy pipeline z buildem obrazów) → 5 (EC2: `pull` / `up`) → 6 (domena i Cloudflare)**. **Faza 7** domyka monitoring (CloudWatch i health checki aplikacji). **Fazy 8–15** to opcjonalne rozszerzenia (S3, Lambda, Kubernetes itd.). To samo środowisko AWS można też postawić w **Terraform** — zob. [Infrastruktura jako kod (Terraform)](#infrastruktura-jako-kod-terraform).

---

## Spis treści

- [Przegląd kosztów](#przegląd-kosztów)
- [Wymagania wstępne](#wymagania-wstępne)
- [Faza 1: Docker (Konteneryzacja)](#faza-1-docker-konteneryzacja)
- [Faza 2: Fundament AWS (IAM + VPC + Budżet)](#faza-2-fundament-aws-iam--vpc--budżet)
- [Faza 3: RDS PostgreSQL](#faza-3-rds-postgresql)
- [Faza 4: GitLab CI/CD](#faza-4-gitlab-cicd)
- [Faza 5: EC2 (Serwer aplikacji)](#faza-5-ec2-serwer-aplikacji)
- [Faza 6: Domena + Cloudflare](#faza-6-domena--cloudflare)
- [Faza 7: CloudWatch (Monitoring)](#faza-7-cloudwatch-monitoring)
- [Infrastruktura jako kod (Terraform)](#infrastruktura-jako-kod-terraform)
- [Faza 8: S3 (Przechowywanie plików)](#faza-8-s3-przechowywanie-plików)
- [Faza 9: CloudFront (Opcjonalny — dla zasobów S3)](#faza-9-cloudfront-opcjonalny--dla-zasobów-s3)
- [Faza 10: DynamoDB](#faza-10-dynamodb)
- [Faza 11: Lambda](#faza-11-lambda)
- [Faza 12: SNS + SQS (Architektura zdarzeniowa)](#faza-12-sns--sqs-architektura-zdarzeniowa)
- [Faza 13: GraphQL](#faza-13-graphql)
- [Faza 14: Redis (Zaawansowane wzorce)](#faza-14-redis-zaawansowane-wzorce)
- [Faza 15: Kubernetes](#faza-15-kubernetes)
- [Rozwiązywanie problemów](#rozwiązywanie-problemów)
- [Porady dotyczące zarządzania kosztami](#porady-dotyczące-zarządzania-kosztami)

---

## Przegląd kosztów

| Usługa AWS | Darmowy limit (12 mies.) | Po przekroczeniu | Szacowany koszt |
|---|---|---|---|
| EC2 t2.micro | 750 h/mies. (1 instancja) | ~$8.50/mies. | $0 |
| RDS db.t3.micro | 750 h/mies., 20 GB | ~$12/mies. | $0 |
| S3 | 5 GB, 20 000 GET, 2 000 PUT | ~$0.023/GB | $0 |
| CloudFront | 1 TB transfer, 10 mln żądań | ~$0.085/GB | $0 |
| DynamoDB | 25 GB, 25 WCU, 25 RCU (bezterminowo) | On-demand pricing | $0 |
| Lambda | 1 mln żądań, 400 000 GB-s (bezterminowo) | $0.20/1M req | $0 |
| SNS | 1 mln publikacji (bezterminowo) | $0.50/1M | $0 |
| SQS | 1 mln żądań (bezterminowo) | $0.40/1M | $0 |
| CloudWatch | 10 alarmów, 5 GB logów | $0.30/alarm | $0 |
| Cognito | 50 000 MAU (bezterminowo) | $0.0055/MAU | $0 |
| Elastic IP | Darmowe gdy przypisane do działającej instancji | $3.65/mies. gdy nieużywane | $0 |
| **Cloudflare** | DNS + CDN + SSL (bezterminowo darmowy) | — | $0 |
| **Domena** | — | Jednorazowo 8–12 $/rok | ~$0.80/mies. |
| **Suma** | | | **~$0–2/mies.** |

> **Uwaga:** Darmowy tier AWS obowiązuje przez 12 miesięcy od założenia konta. DynamoDB, Lambda, SNS i SQS mają bezterminowe darmowe limity.

---

## Wymagania wstępne

Przed rozpoczęciem upewnij się, że masz:

1. **Konto AWS** — zarejestruj się na [aws.amazon.com](https://aws.amazon.com) (wymagana karta kredytowa, ale nie zostaniesz obciążony przy darmowym tierze)
2. **Docker Desktop** — zainstalowany i uruchomiony (`docker --version`)
3. **AWS CLI v2** — [instrukcja instalacji](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
4. **kubectl** — do zarządzania Kubernetes (faza 15)
5. **Konto Cloudflare** — darmowe na [cloudflare.com](https://cloudflare.com)
6. **Git** + konto GitLab (darmowe)
7. **Node.js 22+** i **pnpm 9**

Weryfikacja narzędzi:

```bash
docker --version          # Docker version 27.x
docker compose version    # Docker Compose version v2.x
aws --version             # aws-cli/2.x
node --version            # v22.x
pnpm --version            # 9.x
```

Konfiguracja AWS CLI (uruchom po utworzeniu użytkownika IAM w fazie 2):

```bash
aws configure
# AWS Access Key ID: <twój-klucz>
# AWS Secret Access Key: <twój-sekret>
# Default region name: eu-central-1
# Default output format: json
```

---

## Faza 1: Docker (Konteneryzacja)

### 1.1 Przegląd istniejących plików Docker

Projekt posiada już pliki Dockerfile zoptymalizowane pod kątem wieloetapowego budowania (multi-stage build). Dzięki temu finalne obrazy są lekkie i zawierają tylko kod produkcyjny.

#### Dockerfile API (`apps/api/Dockerfile`)

```dockerfile
FROM node:22-alpine AS base
# Binarka Cypressa (tylko do testów) nigdy nie jest potrzebna w obrazach
ENV CYPRESS_INSTALL_BINARY=0
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/client/package.json ./apps/client/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY . .

ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
RUN pnpm --filter api exec prisma generate
RUN pnpm --filter api run build
RUN pnpm --filter api deploy --prod /prod/api
# (+ krok kopiujący @prisma/client-runtime-utils, którego `pnpm deploy` nie zabiera)

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    API_PORT=4000 \
    DB_SSL_CA_PATH=/etc/ssl/certs/rds-global-bundle.pem

# npm zostaje (zaktualizowany) dla `npx prisma migrate deploy`; corepack jest usuwany
RUN npm install -g npm@11.21.2 && npm cache clean --force && \
    rm -rf /usr/local/lib/node_modules/corepack /usr/local/bin/corepack

# Pakiet CA Amazon RDS – API weryfikuje certyfikat TLS bazy
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /etc/ssl/certs/rds-global-bundle.pem

COPY --from=builder --chown=node:node /prod/api/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/apps/api/dist ./dist
COPY --from=builder --chown=node:node /app/apps/api/prisma ./prisma
COPY --from=builder --chown=node:node /app/apps/api/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=node:node /prod/api/package.json ./
USER node

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.API_PORT||4000)+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/src/main.js"]
```

(Wersja skrócona — pełny plik: `apps/api/Dockerfile`.)

Kluczowe elementy:
- **Etap `base`** — przygotowuje Node.js 22 Alpine z pnpm; `CYPRESS_INSTALL_BINARY=0` pomija pobieranie binarki Cypressa przy `pnpm install` (potrzebuje jej tylko job e2e w CI)
- **Etap `builder`** — instaluje zależności, generuje klienta Prisma, buduje API i wyodrębnia produkcyjne zależności (`pnpm deploy --prod`)
- **Etap `runner`** — kopiuje tylko wyniki budowania, produkcyjne node_modules, `prisma/` i `prisma.config.ts` (Prisma 7 czyta z niego URL bazy dla `migrate deploy`)
- `DATABASE_URL` w etapie builder to atrapa — Prisma potrzebuje go do `generate`, ale nie łączy się z bazą
- **Użytkownik nieuprzywilejowany** — kontener działa jako `node` (uid 1000, wbudowany w oficjalny obraz), nie jako root
- **HEALTHCHECK** — co 30 s odpytuje `/health/live`; `docker ps` pokazuje `healthy`/`unhealthy`, a Compose może na to czekać (`depends_on: condition: service_healthy`, `up --wait`)
- **Pakiet CA RDS** — wbudowany w `/etc/ssl/certs/rds-global-bundle.pem`, wskazuje na niego `DB_SSL_CA_PATH`; API weryfikuje certyfikat serwera RDS (zob. [3.4](#34-connection-string))
- **npm zaktualizowany, corepack usunięty** — wersje dołączone do obrazu bazowego mają znane CVE, które zablokowałby skan obrazów w CI (Trivy)

#### Dockerfile klienta (`apps/client/Dockerfile`)

```dockerfile
FROM node:22-alpine AS base
ENV CYPRESS_INSTALL_BINARY=0
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/client/package.json ./apps/client/
COPY apps/api/package.json ./apps/api/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY . .

ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ARG AWS_COGNITO_REGION
ARG AWS_COGNITO_USER_POOL_ID
ARG AWS_COGNITO_CLIENT_ID
ARG AWS_COGNITO_DOMAIN

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    AWS_COGNITO_REGION=$AWS_COGNITO_REGION \
    AWS_COGNITO_USER_POOL_ID=$AWS_COGNITO_USER_POOL_ID \
    AWS_COGNITO_CLIENT_ID=$AWS_COGNITO_CLIENT_ID \
    AWS_COGNITO_DOMAIN=$AWS_COGNITO_DOMAIN

RUN pnpm --filter client run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Serwer standalone potrzebuje tylko `node`: usuwamy npm/corepack (i ich podatne zależności)
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/client/.next/standalone ./
COPY --from=builder /app/apps/client/.next/static ./apps/client/.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "apps/client/server.js"]
```

Kluczowe elementy:
- **Build args** — zmienne `NEXT_PUBLIC_*` i `AWS_COGNITO_*` muszą być podane w czasie budowania, ponieważ Next.js je wkompilowuje w kod JavaScript
- **`output: 'standalone'`** — w `next.config.ts` włączony jest tryb standalone, dzięki czemu Next.js generuje samodzielny serwer Node.js (bez potrzeby pełnych node_modules)
- **Bezpieczeństwo** — kontener uruchamiany jako użytkownik `nextjs` (nie root); w obrazie runtime **nie ma npm, npx ani corepack** — tylko `node`
- **HEALTHCHECK** — co 30 s odpytuje publiczną stronę `/login`

### 1.2 Plik .dockerignore

Plik `.dockerignore` wyklucza niepotrzebne pliki z kontekstu budowania Docker:

```
**/node_modules
**/.next
**/dist
**/.turbo
coverage
.git
.gitignore
.env
.env.*
!.env.example
docker/dynamodb/*.db
*.md
.DS_Store
Thumbs.db
.vscode
.idea
*.pem
npm-debug.log*

# Test / tooling output
**/storybook-static
**/.next-e2e
**/cypress/screenshots
**/cypress/videos
.claude
```

Wzorzec `**/` dopasowuje katalogi na dowolnym poziomie zagnieżdżenia. Plik `.env` jest wykluczony, aby przypadkiem nie wkompilować sekretów do obrazu.

### 1.3 Docker Compose produkcyjny

Plik `docker-compose.prod.yml` definiuje pełny stos produkcyjny:

```yaml
services:
  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    container_name: assetfolio-api
    ports:
      - "${API_PORT:-4000}:4000"
    environment:
      NODE_ENV: production
      API_PORT: 4000
      DATABASE_URL: "postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}?schema=public"
      REDIS_HOST: redis
      REDIS_PORT: 6379
      CORS_ORIGIN: ${CORS_ORIGIN:-http://localhost:3000}
      AWS_COGNITO_REGION: ${AWS_COGNITO_REGION}
      AWS_COGNITO_USER_POOL_ID: ${AWS_COGNITO_USER_POOL_ID}
      AWS_COGNITO_CLIENT_ID: ${AWS_COGNITO_CLIENT_ID}
      FINNHUB_API_KEY: ${FINNHUB_API_KEY}
      COINGECKO_API_KEY: ${COINGECKO_API_KEY}
      GOLDAPI_KEY: ${GOLDAPI_KEY:-}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - app-network

  client:
    build:
      context: .
      dockerfile: apps/client/Dockerfile
      args:
        NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL:-http://localhost:4000}
        NEXT_PUBLIC_APP_URL: ${NEXT_PUBLIC_APP_URL:-http://localhost:3000}
        AWS_COGNITO_REGION: ${AWS_COGNITO_REGION}
        AWS_COGNITO_USER_POOL_ID: ${AWS_COGNITO_USER_POOL_ID}
        AWS_COGNITO_CLIENT_ID: ${AWS_COGNITO_CLIENT_ID}
        AWS_COGNITO_DOMAIN: ${AWS_COGNITO_DOMAIN}
    container_name: assetfolio-client
    depends_on:
      api:
        condition: service_healthy
    ports:
      - "3000:3000"
    restart: unless-stopped
    networks:
      - app-network

  postgres:
    image: postgres:16-alpine
    container_name: assetfolio-postgres
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    container_name: assetfolio-redis
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5
    restart: unless-stopped
    networks:
      - app-network

  pgadmin:
    image: dpage/pgadmin4
    # ... (port 5050, zależy od postgres)

  migrate:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
      target: builder
    container_name: assetfolio-migrate
    command: sh -c "cd apps/api && npx prisma migrate deploy"
    environment:
      DATABASE_URL: "postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}?schema=public"
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - app-network
    profiles:
      - migrate

volumes:
  postgres_data:
  redis_data:

networks:
  app-network:
    driver: bridge
```

Kluczowe elementy:
- **Healthchecks** — PostgreSQL i Redis mają testy zdrowotności; API uruchomi się dopiero gdy bazy będą gotowe, a klient dopiero gdy API będzie **healthy** (HEALTHCHECK obrazu API na `/health/live`)
- **Serwis `migrate`** — profil `migrate` oznacza, że nie uruchomi się automatycznie; trzeba go wywołać jawnie
- **Sieć `app-network`** — wszystkie kontenery komunikują się po wewnętrznej sieci Docker (nazwy serwisów to hosty: `postgres`, `redis`)
- **Tryb uwierzytelniania** — stos produkcyjny nie ustawia `AUTH_MODE`, więc API działa w domyślnym trybie **`cognito`** (zob. [Tryb uwierzytelniania](#auth-mode-produkcja))

> **Compose do developmentu (`docker-compose.yml`)** działa inaczej: `docker compose up -d` uruchamia **tylko PostgreSQL i Redis** (wszystko, czego potrzebuje `pnpm dev`). pgAdmin (`:5050`), DynamoDB Local (`:8000`) i jego panel (`:8001`) są w profilu `tools`: `docker compose --profile tools up -d`.

### 1.4 Konfiguracja Next.js (output: 'standalone')

Plik `apps/client/next.config.ts` musi zawierać `output: 'standalone'`, aby Next.js wygenerował samodzielny serwer:

```typescript
const nextConfig: NextConfig = {
  output: 'standalone',
  // ...
};
```

Bez tego ustawienia Dockerfile klienta nie zadziała — nie będzie pliku `server.js` w katalogu `.next/standalone`.

### 1.5 Budowanie obrazów

Obrazy budujemy z katalogu głównego monorepo (kontekst to `.`, czyli root):

```bash
# Budowanie API
docker build -f apps/api/Dockerfile -t assetfolio-api .

# Budowanie klienta (z build args)
docker build -f apps/client/Dockerfile \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 \
  --build-arg NEXT_PUBLIC_APP_URL=http://localhost:3000 \
  --build-arg AWS_COGNITO_REGION=eu-central-1 \
  --build-arg AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXX \
  --build-arg AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxx \
  --build-arg AWS_COGNITO_DOMAIN=assetfolio.auth.eu-central-1.amazoncognito.com \
  -t assetfolio-client .
```

### 1.6 Testowanie lokalne

Utwórz plik `.env.production` w katalogu głównym:

```env
POSTGRES_USER=assetfolio
POSTGRES_PASSWORD=silne-haslo-123
POSTGRES_DB=assetfolio
CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
AWS_COGNITO_REGION=eu-central-1
AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXX
AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxx
AWS_COGNITO_DOMAIN=assetfolio.auth.eu-central-1.amazoncognito.com
FINNHUB_API_KEY=twoj-klucz
COINGECKO_API_KEY=twoj-klucz
```

Uruchomienie:

```bash
# Uruchomienie całego stosu
docker compose -f docker-compose.prod.yml --env-file .env.production up --build -d

# Sprawdzenie logów
docker compose -f docker-compose.prod.yml logs -f

# Uruchomienie migracji (jednorazowo, po starcie bazy)
docker compose -f docker-compose.prod.yml --env-file .env.production \
  --profile migrate run --rm migrate

# Sprawdzenie statusu kontenerów
docker compose -f docker-compose.prod.yml ps
```

Po uruchomieniu:
- Klient: http://localhost:3000
- API: http://localhost:4000 (Swagger: http://localhost:4000/api/docs)
- Health check: http://localhost:4000/health/live i http://localhost:4000/health/ready

**Endpointy zdrowia** (publiczne, bez tokena):

| Endpoint | Znaczenie | Zastosowanie |
| --- | --- | --- |
| `GET /health/live` | Liveness — proces działa (`/` zwraca to samo) | HEALTHCHECK Dockera, decyzje o restarcie |
| `GET /health/ready` | Readiness — `200` gdy baza odpowiada, **`503`** gdy nie (w treści także status Redisa `up`/`down`) | Health check load balancera, monitoring uptime, sprawdzenie po wdrożeniu |

`docker compose ps` pokazuje `(healthy)` przy `api` i `client`, gdy ich HEALTHCHECK przechodzi.

<a id="auth-mode-produkcja"></a>
> **Tryb uwierzytelniania:** API obsługuje `AUTH_MODE=cognito` (domyślny) i `AUTH_MODE=local` (demo-użytkownik jednym kliknięciem, development bez AWS — ustawiony w `.env.example`). **Produkcja musi używać Cognito**: API odmawia startu z `AUTH_MODE=local` przy `NODE_ENV=production` (`apps/api/src/auth/auth-mode.ts`). Nigdy nie wpisuj `AUTH_MODE=local` do `.env.production`. Klient wkompilowuje tryb w czasie builda (`NEXT_PUBLIC_AUTH_MODE` w `next.config.ts`, domyślnie `cognito`); build Dockera nie widzi lokalnego `.env` (wykluczony w `.dockerignore`), więc obrazy budowane lokalnie i w CI używają Cognito.

### 1.7 Zatrzymywanie i czyszczenie

```bash
# Zatrzymanie
docker compose -f docker-compose.prod.yml down

# Zatrzymanie z usunięciem wolumenów (UWAGA: kasuje dane bazy!)
docker compose -f docker-compose.prod.yml down -v
```

---

## Faza 2: Fundament AWS (IAM + VPC + Budżet)

### 2.1 Zakładanie konta AWS

1. Wejdź na [aws.amazon.com](https://aws.amazon.com) i kliknij „Create an AWS Account"
2. Podaj adres email, nazwę konta i dane karty kredytowej
3. Wybierz plan „Basic (Free)"
4. Po weryfikacji zaloguj się do AWS Management Console

### 2.2 Włączanie alertów rozliczeniowych

```bash
# Opcjonalnie: monitor Cost Anomaly Detection (nowy monitor — nie mylić z update)
# update-anomaly-monitor wymaga --monitor-arn istniejącego monitora
# API Cost Management bywa kojarzone z us-east-1 — jeśli polecenie zwróci błąd regionu, dodaj: --region us-east-1
aws ce create-anomaly-monitor \
  --anomaly-monitor '{
    "MonitorName": "assetfolio-cost-monitor",
    "MonitorType": "DIMENSIONAL",
    "MonitorDimension": "SERVICE"
  }' \
  --region eu-central-1
```

W konsoli AWS: **Billing → Billing preferences** → zaznacz:
- „Receive Free Tier Usage Alerts"
- „Receive Billing Alerts"
- Podaj adres email

### 2.3 AWS Budgets — budżet zerowy z alertem

```bash
aws budgets create-budget \
  --account-id $(aws sts get-caller-identity --query Account --output text) \
  --budget '{
    "BudgetName": "assetfolio-zero-budget",
    "BudgetLimit": {
      "Amount": "1",
      "Unit": "USD"
    },
    "BudgetType": "COST",
    "TimeUnit": "MONTHLY"
  }' \
  --notifications-with-subscribers '[
    {
      "Notification": {
        "NotificationType": "ACTUAL",
        "ComparisonOperator": "GREATER_THAN",
        "Threshold": 1,
        "ThresholdType": "ABSOLUTE_VALUE"
      },
      "Subscribers": [
        {
          "SubscriptionType": "EMAIL",
          "Address": "twoj@email.com"
        }
      ]
    }
  ]'
```

Otrzymasz email gdy faktyczne koszty przekroczą $1. Zmień `Address` na swój adres email.

### 2.4 IAM — użytkownik administracyjny

Nigdy nie używaj konta root do codziennej pracy. Utwórz użytkownika administracyjnego:

```bash
# Utwórz użytkownika admin
aws iam create-user --user-name admin-user

# Dodaj do grupy administratorów
aws iam create-group --group-name Admins
aws iam attach-group-policy \
  --group-name Admins \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess
aws iam add-user-to-group --user-name admin-user --group-name Admins

# Utwórz klucze dostępu
aws iam create-access-key --user-name admin-user
```

**Włącz MFA** (uwierzytelnianie wieloskładnikowe) w konsoli:
IAM → Users → admin-user → Security credentials → MFA → Assign MFA device

### 2.5 IAM — użytkownik CI/CD

Osobny użytkownik z minimalnymi uprawnieniami do wdrożeń:

```bash
aws iam create-user --user-name ci-deploy

# Utwórz politykę
aws iam create-policy \
  --policy-name CiDeployPolicy \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Sid": "EC2Connect",
        "Effect": "Allow",
        "Action": [
          "ec2:DescribeInstances",
          "ec2:DescribeInstanceStatus"
        ],
        "Resource": "*"
      },
      {
        "Sid": "ECRAccess",
        "Effect": "Allow",
        "Action": [
          "ecr:GetAuthorizationToken",
          "ecr:BatchCheckLayerAvailability",
          "ecr:GetDownloadUrlForLayer",
          "ecr:PutImage",
          "ecr:InitiateLayerUpload",
          "ecr:UploadLayerPart",
          "ecr:CompleteLayerUpload",
          "ecr:BatchGetImage"
        ],
        "Resource": "*"
      },
      {
        "Sid": "S3Assets",
        "Effect": "Allow",
        "Action": [
          "s3:PutObject",
          "s3:GetObject",
          "s3:ListBucket"
        ],
        "Resource": [
          "arn:aws:s3:::assetfolio-assets",
          "arn:aws:s3:::assetfolio-assets/*"
        ]
      }
    ]
  }'

# Przypisz politykę do użytkownika
aws iam attach-user-policy \
  --user-name ci-deploy \
  --policy-arn arn:aws:iam::$(aws sts get-caller-identity --query Account --output text):policy/CiDeployPolicy

# Utwórz klucze dostępu
aws iam create-access-key --user-name ci-deploy
```

Zapisz `AccessKeyId` i `SecretAccessKey` — będą potrzebne w fazie 4 (GitLab CI/CD).

**Wersja z plikiem JSON (jak w angielskim DEPLOYMENT.md)** — dla długiej polityki wygodniej jest trzymać dokument w repo:

Utwórz `ci-deploy-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ECRAccess",
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage",
        "ecr:PutImage",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload",
        "ecr:CreateRepository",
        "ecr:DescribeRepositories"
      ],
      "Resource": "*"
    },
    {
      "Sid": "S3Access",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:ListBucket",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::assetfolio-assets",
        "arn:aws:s3:::assetfolio-assets/*"
      ]
    },
    {
      "Sid": "EC2Describe",
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeInstanceStatus"
      ],
      "Resource": "*"
    }
  ]
}
```

```bash
aws iam create-policy \
  --policy-name ci-deploy-policy \
  --policy-document file://ci-deploy-policy.json

aws iam attach-user-policy \
  --user-name ci-deploy \
  --policy-arn arn:aws:iam::$(aws sts get-caller-identity --query Account --output text):policy/ci-deploy-policy
```

(Możesz użyć **albo** inline JSON z początku sekcji, **albo** pliku — nie obu naraz dla tej samej polityki o tej samej nazwie.)

### 2.6 VPC — Virtual Private Cloud

Utworzymy sieć VPC w regionie `eu-central-1` (Frankfurt):

```bash
# Ustaw region
export AWS_DEFAULT_REGION=eu-central-1

# Utwórz VPC
VPC_ID=$(aws ec2 create-vpc \
  --cidr-block 10.0.0.0/16 \
  --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=assetfolio-vpc}]' \
  --query 'Vpc.VpcId' --output text)

echo "VPC ID: $VPC_ID"

# Włącz DNS hostname (wymagane dla RDS)
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-hostnames '{"Value":true}'
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-support '{"Value":true}'
```

#### Podsieci publiczne (dla EC2, load balancera)

```bash
# Podsieć publiczna AZ-a
PUBLIC_SUBNET_A=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.1.0/24 \
  --availability-zone eu-central-1a \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-public-a}]' \
  --query 'Subnet.SubnetId' --output text)

# Podsieć publiczna AZ-b
PUBLIC_SUBNET_B=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.2.0/24 \
  --availability-zone eu-central-1b \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-public-b}]' \
  --query 'Subnet.SubnetId' --output text)
```

#### Podsieci prywatne (dla RDS)

```bash
# Podsieć prywatna AZ-a
PRIVATE_SUBNET_A=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.10.0/24 \
  --availability-zone eu-central-1a \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-private-a}]' \
  --query 'Subnet.SubnetId' --output text)

# Podsieć prywatna AZ-b
PRIVATE_SUBNET_B=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.11.0/24 \
  --availability-zone eu-central-1b \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-private-b}]' \
  --query 'Subnet.SubnetId' --output text)
```

#### Internet Gateway i tablica routingu

```bash
# Internet Gateway
IGW_ID=$(aws ec2 create-internet-gateway \
  --tag-specifications 'ResourceType=internet-gateway,Tags=[{Key=Name,Value=assetfolio-igw}]' \
  --query 'InternetGateway.InternetGatewayId' --output text)

aws ec2 attach-internet-gateway --internet-gateway-id $IGW_ID --vpc-id $VPC_ID

# Tablica routingu dla podsieci publicznych
RTB_PUBLIC=$(aws ec2 create-route-table \
  --vpc-id $VPC_ID \
  --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=assetfolio-public-rtb}]' \
  --query 'RouteTable.RouteTableId' --output text)

aws ec2 create-route \
  --route-table-id $RTB_PUBLIC \
  --destination-cidr-block 0.0.0.0/0 \
  --gateway-id $IGW_ID

# Przypisz podsieci publiczne do tablicy routingu
aws ec2 associate-route-table --route-table-id $RTB_PUBLIC --subnet-id $PUBLIC_SUBNET_A
aws ec2 associate-route-table --route-table-id $RTB_PUBLIC --subnet-id $PUBLIC_SUBNET_B

# Automatyczny publiczny IP dla podsieci publicznych
aws ec2 modify-subnet-attribute --subnet-id $PUBLIC_SUBNET_A --map-public-ip-on-launch
aws ec2 modify-subnet-attribute --subnet-id $PUBLIC_SUBNET_B --map-public-ip-on-launch
```

### 2.7 Grupy zabezpieczeń (Security Groups)

```bash
# SG dla EC2 (serwer aplikacji)
SG_EC2=$(aws ec2 create-security-group \
  --group-name assetfolio-ec2-sg \
  --description "Security group for EC2 app server" \
  --vpc-id $VPC_ID \
  --query 'GroupId' --output text)

# SSH (ogranicz do swojego IP w produkcji!)
aws ec2 authorize-security-group-ingress --group-id $SG_EC2 \
  --protocol tcp --port 22 --cidr 0.0.0.0/0

# HTTP + HTTPS (Cloudflare będzie proxy)
aws ec2 authorize-security-group-ingress --group-id $SG_EC2 \
  --protocol tcp --port 80 --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id $SG_EC2 \
  --protocol tcp --port 443 --cidr 0.0.0.0/0

# SG dla RDS (tylko z EC2)
SG_RDS=$(aws ec2 create-security-group \
  --group-name assetfolio-rds-sg \
  --description "Security group for RDS PostgreSQL" \
  --vpc-id $VPC_ID \
  --query 'GroupId' --output text)

aws ec2 authorize-security-group-ingress --group-id $SG_RDS \
  --protocol tcp --port 5432 --source-group $SG_EC2
```

Takie ustawienie gwarantuje, że do bazy danych RDS może się połączyć **wyłącznie** instancja EC2 — żaden ruch z internetu nie dochodzi do bazy.

---

## Faza 3: RDS PostgreSQL

### 3.1 Grupa podsieci dla RDS

RDS wymaga grupy podsieci (subnet group) z co najmniej dwoma podsieciami w różnych strefach dostępności:

```bash
aws rds create-db-subnet-group \
  --db-subnet-group-name assetfolio-db-subnet \
  --db-subnet-group-description "Podsieci prywatne dla RDS" \
  --subnet-ids "$PRIVATE_SUBNET_A" "$PRIVATE_SUBNET_B"
```

### 3.2 Tworzenie instancji RDS

```bash
aws rds create-db-instance \
  --db-instance-identifier assetfolio-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 16.11 \
  --master-username assetfolio_admin \
  --master-user-password 'BardzoSilneHaslo123!' \
  --allocated-storage 20 \
  --storage-type gp2 \
  --db-name assetfolio \
  --vpc-security-group-ids $SG_RDS \
  --db-subnet-group-name assetfolio-db-subnet \
  --no-multi-az \
  --backup-retention-period 7 \
  --no-publicly-accessible \
  --storage-encrypted \
  --tags Key=Name,Value=assetfolio-db
```

Parametry wyjaśnienie:
- **db.t3.micro** — darmowy tier (750 h/mies.)
- **20 GB gp2** — darmowy tier (20 GB)
- **--no-multi-az** — bez replikacji (oszczędność kosztów, wystarczające na potrzeby nauki)
- **--no-publicly-accessible** — baza dostępna tylko z VPC
- **--storage-encrypted** — szyfrowanie danych w spoczynku
- **--backup-retention-period 7** — automatyczne backupy przez 7 dni

Tworzenie instancji trwa 5–10 minut. Sprawdź status:

```bash
aws rds describe-db-instances \
  --db-instance-identifier assetfolio-db \
  --query 'DBInstances[0].DBInstanceStatus' \
  --output text
```

Poczekaj na status `available` (alternatywa — czekanie w CLI):

```bash
aws rds wait db-instance-available --db-instance-identifier assetfolio-db
```

### 3.3 Uzyskanie adresu endpointu

```bash
RDS_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier assetfolio-db \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text)

echo "RDS Endpoint: $RDS_ENDPOINT"
```

### 3.4 Connection string

Format dla Prisma:

```
postgresql://assetfolio_admin:BardzoSilneHaslo123!@<RDS_ENDPOINT>:5432/assetfolio?schema=public
```

Przykład:

```
postgresql://assetfolio_admin:BardzoSilneHaslo123!@assetfolio-db.xxxxxxxxxxxx.eu-central-1.rds.amazonaws.com:5432/assetfolio?schema=public
```

Używaj **standardowego endpointu RDS** (`*.rds.amazonaws.com`), a nie adresu IP ani własnego CNAME: API rozpoznaje RDS po nazwie hosta i tylko wtedy włącza TLS z weryfikacją certyfikatu.

#### TLS do RDS (weryfikacja certyfikatu)

Dla hostów `*.rds.amazonaws.com` API (`apps/api/src/prisma/pool-config.ts`) zawsze łączy się po TLS **i weryfikuje certyfikat serwera** pakietem CA Amazon RDS (wcześniej było `rejectUnauthorized: false`, co pozwalało na atak man-in-the-middle). Parametry w stylu libpq, np. `sslmode=...` w `DATABASE_URL`, API pomija i stosuje własne ustawienia TLS.

| Zmienna | Domyślnie | Znaczenie |
| --- | --- | --- |
| `DB_SSL_CA_PATH` | `/etc/ssl/certs/rds-global-bundle.pem` (wbudowany w obraz API) | Pakiet PEM do weryfikacji certyfikatu RDS |
| `DB_SSL_REJECT_UNAUTHORIZED` | `true` | **Tylko awaryjnie.** `false` zostawia TLS, ale pomija weryfikację |

- **W Dockerze (EC2):** nic nie trzeba robić — pakiet jest w obrazie, a `DB_SSL_CA_PATH` na niego wskazuje.
- **Lokalne uruchomienie API na RDS** (np. przez tunel SSH lub tymczasowo dopuszczone IP): pobierz pakiet i wskaż go zmienną, inaczej API nie wystartuje (`RDS CA bundle not found`):

  ```bash
  curl -fsSLo rds-global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
  # w .env
  DB_SSL_CA_PATH=./rds-global-bundle.pem
  ```

- **Tylko awaryjnie:** jeśli weryfikacja certyfikatu blokuje produkcję (np. rotacja CA), ustaw `DB_SSL_REJECT_UNAUTHORIZED=false` w `.env.production` (`docker-compose.ec2.yml` przekazuje tę zmienną), wdroż ponownie, usuń przyczynę i **usuń zmienną** — przywraca ryzyko MITM.

### 3.5 Migracje Prisma na RDS

Migracje uruchamiamy z instancji EC2 (faza 5) lub z lokalnego komputera przez tunel SSH:

```bash
# Z EC2 (po SSH), z katalogu repozytorium — wymaga wcześniejszego pobrania obrazu api z rejestru (§ 5.8):
cd /home/ubuntu/assetfolio
docker compose -f docker-compose.ec2.yml --env-file .env.production run --rm \
  api sh -c "./node_modules/.bin/prisma migrate deploy"
```

Alternatywnie, bezpośrednio z klientem Prisma:

```bash
export DATABASE_URL="postgresql://assetfolio_admin:BardzoSilneHaslo123!@<RDS_ENDPOINT>:5432/assetfolio?schema=public"
cd apps/api
pnpm db:migrate        # = prisma migrate deploy
```

`apps/api/package.json` udostępnia skrypty: `db:migrate` (`prisma migrate deploy`), `db:seed` (idempotentne dane demo z `prisma/seed.ts`) i `db:setup` (migracje + generate + seed). Nie uruchamiaj `db:seed` na produkcji, chyba że chcesz tam mieć dane demo.

Jeśli `migrate deploy` kończy się błędem `P3009` lub „column already exists”, zob. [Prisma: P3009 / „column already exists”](#prisma-p3009--column-already-exists-zmieniona-historia-migracji).

---

## Faza 4: GitLab CI/CD

> **Kolejność z EC2:** Zmienną `EC2_HOST` (Elastic IP z fazy 5) możesz dodać **dopiero po utworzeniu instancji**. Wcześniej warto już wypchnąć repozytorium, utworzyć `.gitlab-ci.yml` i uruchomić joby **build** na `master` — obrazy trafią do Container Registry **bez** działającego serwera. Ręczny job **deploy** ma sens dopiero, gdy faza 5 jest zakończona i na EC2 leży `.env.production` z `ASSETFOLIO_*`.

### 4.1 Przygotowanie

GitLab oferuje 400 minut CI/CD miesięcznie na darmowym planie. Używamy GitLab Container Registry (darmowy, bez ograniczeń) do przechowywania obrazów Docker.

### 4.2 Zmienne w GitLab

Przejdź do **Settings → CI/CD → Variables** w projekcie GitLab i dodaj:

| Zmienna                   | Wartość                                         | Chroniona | Maskowana |
|---------------------------|-------------------------------------------------|-----------|-----------|
| `EC2_HOST`                | `<Elastic IP>`                                  | Tak       | Nie       |
| `EC2_SSH_KEY`             | Zawartość `assetfolio-key.pem`                  | Tak       | Nie       |
| `EC2_USER`                | `ubuntu`                                        | Tak       | Nie       |
| `POSTGRES_USER`           | `assetfolio_admin`                              | Tak       | Tak       |
| `POSTGRES_PASSWORD`       | `BardzoSilneHaslo123!`                          | Tak       | Tak       |
| `DATABASE_URL`            | `postgresql://...@rds-endpoint:5432/assetfolio` | Tak       | Tak       |
| `AWS_COGNITO_REGION`      | `eu-central-1`                                  | Tak       | Nie       |
| `AWS_COGNITO_USER_POOL_ID`| `eu-central-1_XXXXXX`                           | Tak       | Tak       |
| `AWS_COGNITO_CLIENT_ID`   | `xxxxxxxxxx`                                    | Tak       | Tak       |
| `AWS_COGNITO_DOMAIN`      | `assetfolio.auth.eu-central-1.amazoncognito.com`| Tak       | Nie       |
| `FINNHUB_API_KEY`         | `twoj-klucz`                                    | Tak       | Tak       |
| `COINGECKO_API_KEY`       | `twoj-klucz`                                    | Tak       | Tak       |
| `NEXT_PUBLIC_APP_URL`     | `https://assetfolio.pl`                         | Tak       | Nie       |
| `NEXT_PUBLIC_API_URL`     | `https://api.assetfolio.pl`                     | Tak       | Nie       |
| `APP_DIR` *(opcjonalna)*  | `/home/ec2-user/assetfolio`                     | Nie       | Nie       |

Obecny `.gitlab-ci.yml` czyta tylko: `EC2_SSH_KEY`, `EC2_HOST`, `EC2_USER`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` i `AWS_COGNITO_*` (build args klienta) oraz `APP_DIR`. Wiersze z bazą danych i kluczami API cenowych **nie są** używane przez pipeline — działające kontenery biorą je z `.env.production` na EC2 — więc w GitLabie możesz je pominąć. `APP_DIR` to katalog z repozytorium na serwerze; job domyślnie używa `/home/ubuntu/assetfolio` (host Ubuntu z fazy 5). Nadpisz ją (i ustaw `EC2_USER=ec2-user`) dla hosta Amazon Linux z Terraform ([Infrastruktura jako kod](#infrastruktura-jako-kod-terraform)). Zmienne chronione (Protected) są dostępne tylko na chronionych gałęziach — `master` jest chroniony domyślnie.

Logowanie do rejestru używa wbudowanych `CI_REGISTRY_USER` / `CI_REGISTRY_PASSWORD` — nie tworzysz ich sam.

Na EC2 w `.env.production` pola `ASSETFOLIO_API_IMAGE` i `ASSETFOLIO_CLIENT_IMAGE` muszą wskazywać **ten sam** projekt w GitLab Container Registry, co zmienna `CI_REGISTRY_IMAGE` w pipeline (np. `registry.gitlab.com/grupa/projekt/api:latest`).

### 4.3 Plik `.gitlab-ci.yml`

Pipeline jest w pliku `.gitlab-ci.yml` w katalogu głównym repozytorium (~300 linii — czytaj go tam; poniżej fragmenty istotne dla wdrożenia). Ma cztery etapy: **test → build → scan → deploy**.

```yaml
stages: [test, build, scan, deploy]

variables:
  API_IMAGE: $CI_REGISTRY_IMAGE/api:$CI_COMMIT_SHORT_SHA
  CLIENT_IMAGE: $CI_REGISTRY_IMAGE/client:$CI_COMMIT_SHORT_SHA
  CYPRESS_INSTALL_BINARY: "0"     # binarki Cypressa potrzebuje tylko job e2e
  # przypięte obrazy narzędzi: TERRAFORM_IMAGE, CHECKOV_IMAGE, GITLEAKS_IMAGE, SEMGREP_IMAGE, TRIVY_IMAGE, PLAYWRIGHT_IMAGE

# Pipeline startuje TYLKO dla merge requestów i dla master
workflow:
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == "master"

build:api:                         # tylko master; build:client analogicznie (+ build args NEXT_PUBLIC_* / Cognito)
  stage: build
  image: docker:27
  services: [docker:27-dind]
  before_script:
    - echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"
  script:
    - docker build -f apps/api/Dockerfile -t $API_IMAGE -t $API_IMAGE_LATEST .
    - docker push $API_IMAGE
    - docker push $API_IMAGE_LATEST

deploy:production:
  variables:
    APP_DIR: /home/ubuntu/assetfolio   # hosty z Terraform (AL2023): /home/ec2-user/assetfolio
  stage: deploy
  rules:
    - if: $CI_COMMIT_BRANCH == "master"
      when: manual
  script:
    # Heredoc bez cudzysłowu przy EOF — zmienne CI muszą rozwinąć się na runnerze, nie na EC2
    - |
      ssh -o StrictHostKeyChecking=no "$EC2_USER@$EC2_HOST" bash -s << EOF
      set -e
      cd "$APP_DIR"
      git pull origin master
      echo "$CI_REGISTRY_PASSWORD" | docker login -u gitlab-ci-token --password-stdin "$CI_REGISTRY"
      docker compose -f docker-compose.ec2.yml --env-file .env.production pull api client
      docker compose -f docker-compose.ec2.yml --env-file .env.production up -d --wait
      docker image prune -f
      EOF
```

`environment.url` joba (w prawdziwym pliku) wskazuje domenę projektu — zmień ją na swoją. Logowanie do rejestru używa `--password-stdin`, więc token nie jest przekazywany jako argument wiersza poleceń.

**Joby:**

| Etap | Job | Kiedy | Co robi |
| --- | --- | --- | --- |
| test | `test:lint` | MR + master | `pnpm lint`, sprawdzanie typów klienta (aplikacja + Cypress) |
| test | `test:api` | MR + master | Testy jednostkowe API z pokryciem + testy e2e HTTP (`test:e2e`) |
| test | `test:client` | MR + master | Testy komponentów Jest + jest-axe, raport pokrycia Cobertura |
| test | `test:e2e` | MR + master | Cypress (obraz `cypress/included`) na buildzie produkcyjnym klienta; API zastąpione `cy.intercept` |
| test | `test:storybook-a11y` | MR + master | Vitest w obrazie Playwright: renderuje każdą story Storybooka, błąd przy naruszeniach axe WCAG A/AA |
| test | `security:secrets` | MR + master | Gitleaks po **całej historii gita** (`GIT_DEPTH: 0`); przejrzane fałszywe alarmy w `.gitleaksignore` |
| test | `security:sast` | MR + master | Semgrep (reguły TypeScript, Node, React, Next.js, JWT, Dockerfile), błąd od poziomu **WARNING** |
| test | `security:dependencies` | MR + master | Trivy (system plików): **naprawialne HIGH/CRITICAL** CVE w lockfile + błędy konfiguracji Dockerfile/compose |
| test | `infra:validate`, `infra:checkov` | MR + master, **tylko przy zmianach w `infra/**`** | `terraform fmt -check` + `validate`; skan polityk Checkov |
| build | `build:storybook` | MR + master | Statyczny Storybook (artefakt dla `pages`) |
| build | `build:api`, `build:client` | master | Budowa obrazów, push `:<short-sha>` i `:latest` do GitLab Container Registry |
| scan | `security:images` | master | Trivy na **wypchniętych** obrazach (naprawialne HIGH/CRITICAL) — błąd **blokuje deploy** |
| deploy | `pages` | master | Publikuje Storybook na GitLab Pages |
| deploy | `deploy:production` | master, **ręcznie** | SSH na EC2 → `git pull` → `pull api client` → `up -d --wait` → `image prune` |

### 4.4 Jak działa pipeline

**Gałąź:** Pipeline uruchamia się **tylko dla merge requestów i `master`** (`workflow:rules`). Sam push na `develop` (ani inną gałąź) **nie** startuje pipeline'u — otwórz merge request, żeby dostać testy i skany bezpieczeństwa. Joby **build**, **scan** i **deploy** działają tylko na `master`. Przy **Run pipeline** wybierz **`master`**, jeśli nie masz gałęzi `main`.

1. **test** — na każdym MR i pushu na `master`: lint, testy jednostkowe/e2e/a11y oraz bramki bezpieczeństwa (Gitleaks, Semgrep, Trivy fs; Terraform przy zmianach w `infra/`). Każdy błąd zatrzymuje pipeline
2. **build** — buduje obrazy Docker i pushuje je do GitLab Container Registry (tylko master)
3. **scan** — Trivy skanuje właśnie wypchnięte obrazy; naprawialne HIGH/CRITICAL CVE blokują deploy
4. **deploy** — `pages` publikuje Storybook; `deploy:production` (`when: manual`) — po kliknięciu: SSH na EC2, `cd $APP_DIR`, `git pull`, `docker login` do rejestru GitLaba, **`docker compose pull`** dla `api` i `client`, **`up -d --wait`** (bez budowania na serwerze), `docker image prune`. `--wait` sprawia, że job kończy się błędem, jeśli kontenery nie staną się **healthy** (HEALTHCHECK Dockera)

Aby uruchomić deploy, w GitLab przejdź do **CI/CD → Pipelines** i kliknij przycisk „Play" przy jobie `deploy:production`. Potem sprawdź `https://api.assetfolio.pl/health/ready` (powinno zwrócić `200` z `"database":"up"`).

> Darmowe 400 minut CI/CD miesięcznie: pełny pipeline (Cypress, Playwright, skany, buildy dind) jest znacznie cięższy niż sam lint i testy — pilnuj zużycia albo podłącz własny runner.

#### Skanowanie bezpieczeństwa — odtworzenie lokalnie

Joby bezpieczeństwa używają przypiętych obrazów (wersje w bloku `variables:` w `.gitlab-ci.yml`). Aby odtworzyć błąd przed pushem, uruchom z katalogu głównego repo (bash; trzymaj tagi zgodne z plikiem CI):

```bash
# Sekrety w całej historii gita (uwzględnia .gitleaksignore)
docker run --rm -v "$PWD:/repo" -w /repo zricethezav/gitleaks:v8.30.1 git . --redact --no-banner

# SAST (błąd od WARNING)
docker run --rm -e SEMGREP_SEND_METRICS=off -v "$PWD:/src" -w /src semgrep/semgrep:1.184.0 \
  semgrep scan --config p/typescript --config p/nodejsscan --config p/react --config p/nextjs \
  --config p/jwt --config p/dockerfile --severity WARNING --severity ERROR --error

# Zależności + konfiguracja Dockerfile/compose
docker run --rm -v "$PWD:/src" -w /src aquasec/trivy:0.76.1 \
  fs --scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed --skip-dirs infra --exit-code 1 .

# Lokalnie zbudowany obraz (jak w security:images)
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:0.76.1 \
  image --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 assetfolio-api
```

Fałszywy alarm Gitleaks dopisuj do `.gitleaksignore` (odcisk `<commit>:<plik>:<reguła>:<linia>`) dopiero po weryfikacji — nigdy nie commituj prawdziwych sekretów; w dokumentacji trzymaj placeholdery.

---

### 4.5 Opcjonalnie: lustro na GitHubie z GitHub Actions

Głównym repo zostaje GitLab. Push mirror utrzymuje [GitHuba](https://github.com/marekszylak/assetfolio) w synchronizacji, a `.github/workflows/ci.yml` uruchamia tam ten sam pipeline (nazwy jobów, wersje narzędzi i progi bramek są takie same jak w `.gitlab-ci.yml`).

1. **Mirror** – na GitHubie utwórz fine-grained token (*tylko to repozytorium*, **Contents: Read and write**, **Workflows: Read and write**). Na GitLabie: **Settings → Repository → Mirroring repositories** → URL `https://github.com/marekszylak/assetfolio.git`, kierunek **Push**, uwierzytelnianie **Username and Password** (login GitHuba + token), opcja **Mirror only protected branches** wyłączona. Od tej pory każdy push i każdy zmergowany MR trafia na GitHuba i uruchamia Actions.
2. **Pages** – **Settings → Pages → Source: GitHub Actions**. Storybook jest publikowany z `master` pod `https://marekszylak.github.io/assetfolio/`.
3. **Variables** (**Settings → Secrets and variables → Actions → Variables**) – `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `AWS_COGNITO_REGION`, `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID`, `AWS_COGNITO_DOMAIN`, opcjonalnie `APP_DIR` (domyślnie `/home/ubuntu/assetfolio`). Te wartości i tak trafiają do bundla w przeglądarce, więc nie są sekretami.
4. **Secrets** – `EC2_SSH_KEY`, `EC2_HOST`, `EC2_USER` (te same wartości co na GitLabie).
5. **Środowisko** – **Settings → Environments → New environment `production`**, dodaj siebie w **Required reviewers**. Job `deploy:production` czeka na Twoje zatwierdzenie, tak jak ręczny job na GitLabie.
6. **Ochrona gałęzi** (opcjonalnie) – wymagaj zielonych checków `test:*` i `security:*` przed merge'em do `master`.

Rejestr: obrazy trafiają do GHCR jako `ghcr.io/marekszylak/assetfolio/api` i `.../client`, z tagiem 8-znakowego SHA commita i `latest`, przez wbudowany `GITHUB_TOKEN` (nic nie trzeba tworzyć). Job deploy loguje się na EC2 tym samym krótkotrwałym tokenem i eksportuje `ASSETFOLIO_API_IMAGE` / `ASSETFOLIO_CLIENT_IMAGE` dla wdrażanego commita. Mają one pierwszeństwo przed `.env.production`, więc serwer nie musi wiedzieć, która platforma zbudowała obrazy. Wygrywa ostatni deploy, dlatego zatwierdzaj wdrożenia produkcyjne na jednej platformie naraz.

---

## Faza 5: EC2 (Serwer aplikacji)

Jak w `DEPLOYMENT.md` używamy **Ubuntu Server 24.04 LTS** (Canonical, AMI oficjalna). To samo `t2.micro` kosztuje tyle samo co Amazon Linux; Ubuntu ma najszerszą bazę tutoriali Dockera i DevOps.

> Alternatywa w Terraform ([Infrastruktura jako kod](#infrastruktura-jako-kod-terraform)) tworzy host **Amazon Linux 2023**: użytkownik `ec2-user`, katalog `/home/ec2-user/assetfolio`, Docker instalowany przez user data. W takim przypadku ustaw w GitLabie `EC2_USER=ec2-user` i `APP_DIR=/home/ec2-user/assetfolio`.

### 5.1 Tworzenie pary kluczy SSH

```bash
aws ec2 create-key-pair \
  --key-name assetfolio-key \
  --query 'KeyMaterial' \
  --output text > assetfolio-key.pem

chmod 400 assetfolio-key.pem
```

Plik `assetfolio-key.pem` przechowuj w bezpiecznym miejscu — jest to jedyny sposób na dostęp SSH do instancji.

### 5.2 Uruchomienie instancji EC2

```bash
# Najnowsze AMI Ubuntu 24.04 (noble), gp3 — owner Canonical
AMI_ID=$(aws ec2 describe-images \
  --owners 099720109477 \
  --filters "Name=name,Values=ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*" \
             "Name=state,Values=available" \
  --query 'sort_by(Images, &CreationDate)[-1].ImageId' --output text)

echo "AMI ID: $AMI_ID"

# Uruchom instancję
INSTANCE_ID=$(aws ec2 run-instances \
  --image-id $AMI_ID \
  --instance-type t2.micro \
  --key-name assetfolio-key \
  --subnet-id $PUBLIC_SUBNET_A \
  --security-group-ids $SG_EC2 \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=assetfolio-server}]' \
  --block-device-mappings '[{"DeviceName":"/dev/sda1","Ebs":{"VolumeSize":20,"VolumeType":"gp3"}}]' \
  --query 'Instances[0].InstanceId' \
  --output text)

echo "Instance ID: $INSTANCE_ID"

aws ec2 wait instance-running --instance-ids $INSTANCE_ID
```

### 5.3 Elastic IP

Elastic IP to stały adres IP, który nie zmienia się po restarcie instancji:

```bash
# Alokuj Elastic IP
ALLOC_ID=$(aws ec2 allocate-address \
  --domain vpc \
  --query 'AllocationId' --output text)

# Przypisz do instancji
aws ec2 associate-address \
  --instance-id $INSTANCE_ID \
  --allocation-id $ALLOC_ID

# Sprawdź publiczny IP
ELASTIC_IP=$(aws ec2 describe-addresses \
  --allocation-ids $ALLOC_ID \
  --query 'Addresses[0].PublicIp' --output text)

echo "Elastic IP: $ELASTIC_IP"
```

Zapisz ten adres — będziesz go potrzebował w konfiguracji DNS (faza 6).

> **Ważne:** Elastic IP jest darmowy tylko gdy jest przypisany do działającej instancji. Gdy instancja jest zatrzymana, naliczane jest ~$3.65/mies.

### 5.4 Połączenie SSH

```bash
ssh -i assetfolio-key.pem ubuntu@$ELASTIC_IP
```

### 5.5 Instalacja Docker na EC2

Po zalogowaniu się na instancję:

```bash
# Aktualizacja systemu
sudo apt update && sudo apt upgrade -y

# Docker (oficjalny skrypt get.docker.com)
curl -fsSL https://get.docker.com | sudo sh

# Grupa docker — bez sudo przy docker compose
sudo usermod -aG docker $USER

# Plugin Docker Compose (pakiet z repozytoriów Ubuntu)
sudo apt install -y docker-compose-plugin git

# Wyloguj się i zaloguj ponownie (grupa docker)
exit
```

Zaloguj się ponownie:

```bash
ssh -i assetfolio-key.pem ubuntu@$ELASTIC_IP

docker --version
docker compose version
```

### 5.6 Klonowanie repozytorium i konfiguracja

```bash
cd /home/ubuntu
git clone https://gitlab.com/twoj-uzytkownik/assetfolio.git
cd assetfolio
```

Utwórz plik `.env.production`:

```bash
cat > .env.production << 'EOF'
# Baza danych — wskazuje na RDS (nie na lokalny kontener PostgreSQL!)
POSTGRES_USER=assetfolio_admin
POSTGRES_PASSWORD=BardzoSilneHaslo123!
POSTGRES_DB=assetfolio
DATABASE_URL=postgresql://assetfolio_admin:BardzoSilneHaslo123!@assetfolio-db.xxxxxxxxxxxx.eu-central-1.rds.amazonaws.com:5432/assetfolio?schema=public

# Redis — kontener Docker na tej samej maszynie
REDIS_HOST=redis
REDIS_PORT=6379

# Adresy
CORS_ORIGIN=https://assetfolio.pl
NEXT_PUBLIC_API_URL=https://api.assetfolio.pl
NEXT_PUBLIC_APP_URL=https://assetfolio.pl

# AWS Cognito
AWS_COGNITO_REGION=eu-central-1
AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXX
AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxx
AWS_COGNITO_DOMAIN=assetfolio.auth.eu-central-1.amazoncognito.com

# API Keys
FINNHUB_API_KEY=twoj-klucz-finnhub
COINGECKO_API_KEY=twoj-klucz-coingecko
GOLDAPI_KEY=twoj-klucz-goldapi

# Obrazy z GitLab Container Registry (ścieżka = Twój projekt na GitLabie)
ASSETFOLIO_API_IMAGE=registry.gitlab.com/twoj-uzytkownik/assetfolio/api:latest
ASSETFOLIO_CLIENT_IMAGE=registry.gitlab.com/twoj-uzytkownik/assetfolio/client:latest

# NIE ustawiaj AUTH_MODE=local – produkcja zawsze używa Cognito (API odrzuca tryb local)
# Tylko awaryjnie, usuń po incydencie: DB_SSL_REJECT_UNAUTHORIZED=false
EOF
```

`DATABASE_URL` musi używać standardowego endpointu `*.rds.amazonaws.com`, żeby API weryfikowało certyfikat RDS (zob. [3.4](#34-connection-string)); pakiet CA jest już w obrazie API.

> **Ważne:** W produkcji na EC2 baza danych to **RDS**, więc nie potrzebujemy kontenera PostgreSQL. Natomiast Redis uruchamiamy jako kontener — nie ma darmowego tieru ElastiCache.

> **Obrazy API i klienta:** Domyślna ścieżka wdrożenia to **budowa w GitLab CI (faza 4) i `docker pull` na EC2**. Nie uruchamiaj `docker compose build` na **t2.micro** (~1 GB RAM) — build Next.js / Nest w kontenerze kończy się **OOM** i może zabić SSH oraz usługi systemowe.

### 5.7 Docker Compose na EC2 (obrazy z rejestru)

W repozytorium jest plik `docker-compose.ec2.yml`: serwisy **api** i **client** używają obrazów ze zmiennych `ASSETFOLIO_API_IMAGE` i `ASSETFOLIO_CLIENT_IMAGE` (wartości ustawiasz w `.env.production`). Redis to publiczny obraz `redis:7-alpine`. Klient czeka, aż API będzie **healthy**, a `DB_SSL_REJECT_UNAUTHORIZED` (domyślnie `true`) to awaryjny wyłącznik weryfikacji certyfikatu RDS (zob. [3.4](#34-connection-string)).

```yaml
services:
  api:
    image: ${ASSETFOLIO_API_IMAGE}
    container_name: assetfolio-api
    ports:
      - "4000:4000"
    environment:
      NODE_ENV: production
      API_PORT: 4000
      DATABASE_URL: ${DATABASE_URL}
      # Tylko awaryjnie – "false" w .env.production pomija weryfikację certyfikatu RDS
      DB_SSL_REJECT_UNAUTHORIZED: ${DB_SSL_REJECT_UNAUTHORIZED:-true}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      CORS_ORIGIN: ${CORS_ORIGIN}
      AWS_COGNITO_REGION: ${AWS_COGNITO_REGION}
      AWS_COGNITO_USER_POOL_ID: ${AWS_COGNITO_USER_POOL_ID}
      AWS_COGNITO_CLIENT_ID: ${AWS_COGNITO_CLIENT_ID}
      FINNHUB_API_KEY: ${FINNHUB_API_KEY}
      COINGECKO_API_KEY: ${COINGECKO_API_KEY}
      GOLDAPI_KEY: ${GOLDAPI_KEY:-}
    depends_on:
      redis:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - app-network

  client:
    image: ${ASSETFOLIO_CLIENT_IMAGE}
    container_name: assetfolio-client
    depends_on:
      api:
        condition: service_healthy
    ports:
      - "3000:3000"
    restart: unless-stopped
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    container_name: assetfolio-redis
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5
    restart: unless-stopped
    networks:
      - app-network

volumes:
  redis_data:

networks:
  app-network:
    driver: bridge
```

### 5.8 Uruchomienie na EC2 (pull + up, bez build na serwerze)

**Kolejność:** Najpierw wypchnij kod do GitLab i uruchom pipeline na `master`, żeby joby **build** wypchnęły obrazy do Container Registry (faza 4). Bez tego `docker pull` nie znajdzie obrazów.

Na EC2 zaloguj się do GitLab Registry (jednorazowo lub przy każdej sesji — hasłem może być [Personal Access Token](https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html) z zakresem `read_registry`, albo [Deploy Token](https://docs.gitlab.com/ee/user/project/deploy_tokens/) z uprawnieniem `read_registry`; **nie** używaj hasła do konta w przeglądarce):

```bash
docker login registry.gitlab.com
```

Następnie:

```bash
cd /home/ubuntu/assetfolio

# Pobranie obrazów z rejestru i start (bez --build)
docker compose -f docker-compose.ec2.yml --env-file .env.production pull
docker compose -f docker-compose.ec2.yml --env-file .env.production up -d --wait

# Status i logi (bez --env-file Compose nie widzi ASSETFOLIO_* i zgłasza błąd „neither an image nor a build”)
docker compose -f docker-compose.ec2.yml --env-file .env.production ps
docker compose -f docker-compose.ec2.yml --env-file .env.production logs -f api
docker compose -f docker-compose.ec2.yml --env-file .env.production logs -f client

# Migracja bazy danych (jednorazowo lub po nowych migracjach)
docker compose -f docker-compose.ec2.yml --env-file .env.production run --rm \
  api sh -c "./node_modules/.bin/prisma migrate deploy"
```

`DATABASE_URL` musi być w `.env.production`. Obraz API zawiera `prisma.config.ts` i pakiet `prisma` (żeby CLI nie pobierało się przez `npx`).

Sprawdź, czy wszystko działa:

```bash
curl -fsS http://localhost:4000/health/live    # API: liveness
curl -fsS http://localhost:4000/health/ready   # API: readiness (503 = brak połączenia z bazą)
curl -fsS http://localhost:3000/login          # Klient Next.js
```

`--wait` czeka, aż wszystkie kontenery będą **healthy** (inaczej kończy się błędem); klient startuje dopiero, gdy API jest healthy. Compose nie ustawia `AUTH_MODE`, więc API działa w domyślnym trybie `cognito`. Jeśli kontener API jest `unhealthy` lub się restartuje, sprawdź `docker logs assetfolio-api` — np. brak pakietu CA RDS (`RDS CA bundle not found`) zatrzymuje go przy starcie, a `/health/ready` zwraca `503`, dopóki baza jest nieosiągalna.

---

## Faza 6: Domena + Cloudflare

### 6.1 Zakup domeny

Rekomendowani rejestratorzy tanich domen:
- **Cloudflare Registrar** — ceny hurtowe (np. `.com` ~$9.77/rok)
- **Porkbun** — tanie domeny (np. `.dev` ~$10/rok)
- **Namecheap** — popularne, czasem promocje

Przykładowo kupujemy `assetfolio.pl` lub `assetfolio.dev`.

### 6.2 Dodanie domeny do Cloudflare

1. Zaloguj się na [dash.cloudflare.com](https://dash.cloudflare.com)
2. Kliknij „Add a Site"
3. Wpisz swoją domenę (np. `assetfolio.pl`)
4. Wybierz plan „Free"
5. Cloudflare zeskanuje istniejące rekordy DNS

### 6.3 Zmiana nameserverów

Cloudflare poda ci dwa nameservery, np.:
```
ada.ns.cloudflare.com
bob.ns.cloudflare.com
```

U swojego rejestratora domen zmień nameservery na te podane przez Cloudflare. Propagacja DNS trwa od kilku minut do 24 godzin.

### 6.4 Rekordy DNS

W panelu Cloudflare → DNS → Records, dodaj:

| Typ | Nazwa | Wartość | Proxy |
|-----|-------|---------|-------|
| A | `@` (root) | `<Elastic IP>` | Proxied (pomarańczowa chmurka) |
| A | `api` | `<Elastic IP>` | Proxied |

Dzięki trybu „Proxied" ruch przechodzi przez Cloudflare, co daje:
- Darmowy CDN
- Darmowy SSL
- Ochronę DDoS
- Ukrycie prawdziwego IP serwera

### 6.5 SSL: Full (Strict)

W panelu Cloudflare → SSL/TLS:
1. Ustaw tryb szyfrowania na **Full (Strict)**
2. W zakładce „Origin Server" → „Create Certificate"
3. Wygeneruj certyfikat Origin CA (ważny 15 lat)
4. Zapisz certyfikat (`origin.pem`) i klucz prywatny (`origin-key.pem`)

### 6.6 Instalacja certyfikatu na EC2 z Nginx

Na instancji EC2:

```bash
# Instalacja Nginx (Ubuntu)
sudo apt update && sudo apt install -y nginx

# Katalog na certyfikaty
sudo mkdir -p /etc/nginx/ssl

# Wgraj certyfikaty (skopiowane z Cloudflare)
sudo tee /etc/nginx/ssl/origin.pem > /dev/null << 'CERT'
-----BEGIN CERTIFICATE-----
(wklej tu treść certyfikatu z Cloudflare)
-----END CERTIFICATE-----
CERT

sudo tee /etc/nginx/ssl/origin-key.pem > /dev/null << 'KEY'
-----BEGIN PRIVATE KEY-----
(wklej tu treść klucza prywatnego z Cloudflare)
-----END PRIVATE KEY-----
KEY

sudo chmod 600 /etc/nginx/ssl/origin-key.pem
```

### 6.7 Konfiguracja Nginx

```bash
sudo tee /etc/nginx/conf.d/assetfolio.conf > /dev/null << 'NGINX'
# Przekierowanie HTTP → HTTPS
server {
    listen 80;
    server_name assetfolio.pl api.assetfolio.pl;
    return 301 https://$host$request_uri;
}

# Klient (frontend)
server {
    listen 443 ssl;
    server_name assetfolio.pl;

    ssl_certificate     /etc/nginx/ssl/origin.pem;
    ssl_certificate_key /etc/nginx/ssl/origin-key.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# API (backend)
server {
    listen 443 ssl;
    server_name api.assetfolio.pl;

    ssl_certificate     /etc/nginx/ssl/origin.pem;
    ssl_certificate_key /etc/nginx/ssl/origin-key.pem;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX
```

Uruchom Nginx:

```bash
sudo nginx -t                  # Test konfiguracji
sudo systemctl enable nginx
sudo systemctl start nginx
```

### 6.8 Rekomendowane ustawienia Cloudflare

W panelu Cloudflare:

- **SSL/TLS → Edge Certificates**: włącz „Always Use HTTPS”
- **SSL/TLS → Edge Certificates**: włącz „Automatic HTTPS Rewrites”
- **Speed → Optimization**: Auto Minify (JS, CSS, HTML)
- **Caching → Configuration**: Browser Cache TTL — „Respect Existing Headers”
- **Security → Settings**: Security Level — „Medium”

### 6.9 Aktualizacja callback URL-i w Cognito

Po ustawieniu domeny musisz zaktualizować dozwolone URL-e w konfiguracji Cognito:

1. Przejdź do **AWS Cognito → User Pools → Twój pool → App integration**
2. Edytuj klienta aplikacji
3. Zmień callback URL-e:
   - `https://assetfolio.pl/api/auth/callback/cognito`
   - `https://assetfolio.pl`
4. Zmień logout URL-e:
   - `https://assetfolio.pl`

### 6.10 Przebudowa obrazów Docker z domenowymi URL-ami

Na EC2, zaktualizuj `.env.production`:

```bash
# Zmień adresy na domenowe
CORS_ORIGIN=https://assetfolio.pl
NEXT_PUBLIC_API_URL=https://api.assetfolio.pl
NEXT_PUBLIC_APP_URL=https://assetfolio.pl
```

Obrazy **klienta** muszą być przebudowane w **GitLab CI** (zmienione `NEXT_PUBLIC_*` są wkompilowywane przy `docker build`). Po zielonym pipeline na `master` na EC2:

```bash
cd /home/ubuntu/assetfolio
docker login registry.gitlab.com   # jeśli sesja wygasła
docker compose -f docker-compose.ec2.yml --env-file .env.production pull client api
docker compose -f docker-compose.ec2.yml --env-file .env.production up -d --wait
sudo systemctl restart nginx
```

Możesz też odpalić ręczny job **deploy** z fazy 4 — zrobi `pull` i `up` za Ciebie.

---

## Faza 7: CloudWatch (Monitoring)

Część ustawień (alarm kosztów) możesz zrobić wcześniej; alarmy EC2/RDS i dashboard mają sens **po** fazach 3–5. Ta faza domyka monitoring po działającej aplikacji.

### 7.1 Alarm kosztów ($1 próg)

Metryki **rozliczeniowe** CloudWatch (`AWS/Billing` / `EstimatedCharges`) są dostępne **tylko w regionie `us-east-1` (N. Virginia)** i obejmują koszty całego konta — niezależnie od tego, gdzie działają zasoby. Dla tej sekcji ustaw `--region us-east-1`. Zob. [AWS: alarm rozliczeniowy](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/monitor_estimated_charges_with_cloudwatch.html).

Najpierw utwórz temat SNS **w `us-east-1`** (ten sam region co alarm):

```bash
aws sns create-topic --name billing-alerts --region us-east-1
aws sns subscribe \
  --topic-arn "arn:aws:sns:us-east-1:$(aws sts get-caller-identity --query Account --output text):billing-alerts" \
  --protocol email \
  --notification-endpoint twoj@email.com \
  --region us-east-1
```

Sprawdź skrzynkę email i potwierdź subskrypcję klikając link.

```bash
aws cloudwatch put-metric-alarm \
  --alarm-name "assetfolio-cost-alarm" \
  --alarm-description "Alert gdy koszty przekroczą $1" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --period 21600 \
  --threshold 1 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --alarm-actions "arn:aws:sns:us-east-1:$(aws sts get-caller-identity --query Account --output text):billing-alerts" \
  --dimensions Name=Currency,Value=USD \
  --region us-east-1
```

### 7.2 Alarm CPU EC2

Metryki EC2 są w regionie instancji (`eu-central-1`). Alarm CloudWatch i temat SNS **muszą być w tym samym regionie** — osobny temat niż `billing-alerts` w `us-east-1`.

Ten alarm dodajesz po uruchomieniu instancji EC2 (**faza 5**). Zamień `i-XXXXXXXXX` na ID instancji. Możesz zasubskrybować ten sam adres email:

```bash
aws sns create-topic --name assetfolio-ops-alerts --region eu-central-1
aws sns subscribe \
  --topic-arn "arn:aws:sns:eu-central-1:$(aws sts get-caller-identity --query Account --output text):assetfolio-ops-alerts" \
  --protocol email \
  --notification-endpoint twoj@email.com \
  --region eu-central-1
```

```bash
aws cloudwatch put-metric-alarm \
  --alarm-name "assetfolio-ec2-cpu-high" \
  --alarm-description "CPU EC2 > 80% przez 5 min" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --dimensions Name=InstanceId,Value=i-XXXXXXXXX \
  --alarm-actions "arn:aws:sns:eu-central-1:$(aws sts get-caller-identity --query Account --output text):assetfolio-ops-alerts" \
  --region eu-central-1
```

### 7.3 Podstawowy dashboard

```bash
aws cloudwatch put-dashboard \
  --dashboard-name "assetfolio-main" \
  --dashboard-body '{
    "widgets": [
      {
        "type": "metric",
        "x": 0, "y": 0, "width": 12, "height": 6,
        "properties": {
          "title": "EC2 CPU Utilization",
          "metrics": [
            ["AWS/EC2", "CPUUtilization", "InstanceId", "i-XXXXXXXXX"]
          ],
          "period": 300,
          "stat": "Average",
          "region": "eu-central-1"
        }
      },
      {
        "type": "metric",
        "x": 12, "y": 0, "width": 12, "height": 6,
        "properties": {
          "title": "RDS CPU Utilization",
          "metrics": [
            ["AWS/RDS", "CPUUtilization", "DBInstanceIdentifier", "assetfolio-db"]
          ],
          "period": 300,
          "stat": "Average",
          "region": "eu-central-1"
        }
      },
      {
        "type": "metric",
        "x": 0, "y": 6, "width": 12, "height": 6,
        "properties": {
          "title": "RDS Database Connections",
          "metrics": [
            ["AWS/RDS", "DatabaseConnections", "DBInstanceIdentifier", "assetfolio-db"]
          ],
          "period": 300,
          "stat": "Average",
          "region": "eu-central-1"
        }
      }
    ]
  }'
```

Dashboard będzie widoczny w konsoli AWS: **CloudWatch → Dashboards → assetfolio-main**.

### 7.4 Health checki aplikacji

Metryki EC2/RDS w CloudWatch nie mówią, czy **aplikacja** odpowiada. Do tego służą endpointy zdrowia API:

- **Monitoring uptime** (dowolny zewnętrzny monitor HTTP, np. darmowy plan usługi uptime): sprawdzaj `https://api.assetfolio.pl/health/ready` i alarmuj przy kodzie innym niż `200`. Endpoint zwraca **`503`**, gdy API nie może połączyć się z bazą, więc wyłapuje problemy z RDS/TLS/siecią, których `/` ani `/health/live` nie pokażą. Dla klienta dodaj `https://assetfolio.pl/login`.
- **Load balancer / orkiestrator** (jeśli kiedyś dodasz ALB lub Kubernetes): health check target group / readiness probe → `/health/ready`; liveness probe → `/health/live`.
- **Na serwerze:** `docker compose -f docker-compose.ec2.yml --env-file .env.production ps` pokazuje stan HEALTHCHECK; `restart: unless-stopped` restartuje kontenery, które się zakończyły.

> Docker nie restartuje kontenera tylko dlatego, że jest `unhealthy` — jedynie go oznacza. O awarii dowiesz się z alertu na `/health/ready`.

---

## Infrastruktura jako kod (Terraform)

Fazy 2, 3, 5 i 7 budują infrastrukturę ręcznie przez AWS CLI — dobre do nauki. Repozytorium zawiera też definicję **Terraform** tego samego środowiska w [`infra/terraform`](../infra/terraform/README.md) (sposób użycia — w jego README). **Nie** zastępuje to kroków z tego poradnika; to alternatywa dla powtarzalnych środowisk staging/produkcja.

| Moduł | Tworzy |
| --- | --- |
| `network` | VPC, 2 podsieci publiczne + 2 prywatne, Internet Gateway, tablice routingu (podsieci prywatne bez trasy do internetu) |
| `app-host` | Host EC2 **Amazon Linux 2023**, Elastic IP, security group, rola IAM; **tylko IMDSv2**, szyfrowany gp3, **SSM Session Manager**; user data instaluje Docker + Compose i tworzy `/home/ec2-user/assetfolio` |
| `database` | RDS **PostgreSQL 16** w podsieciach prywatnych, hasło generowane i trzymane w **Secrets Manager**, `rds.force_ssl`, backupy |
| `cognito` | User pool, domena Hosted UI, klient SPA (bez sekretu), opcjonalnie Google IdP |
| `monitoring` | Temat SNS + alarmy CloudWatch (status check / CPU EC2, CPU / wolne miejsce RDS) |

```bash
cd infra/terraform
terraform init -backend-config=backend/staging.s3.tfbackend   # zdalny stan w S3, zob. README
terraform plan  -var-file=envs/staging.tfvars -out=staging.tfplan
terraform apply staging.tfplan
terraform output app_public_ip      # → rekord A w Cloudflare
terraform output -raw db_endpoint   # → host w DATABASE_URL
```

Różnice względem ścieżki ręcznej, ważne przy wdrożeniu:
- Użytkownik hosta to **`ec2-user`** → ustaw w GitLabie `EC2_USER=ec2-user` i `APP_DIR=/home/ec2-user/assetfolio` (job `deploy:production` domyślnie używa ścieżki z Ubuntu).
- SSH jest **domyślnie zamknięte** (`ssh_allowed_cidrs = []`) i nie jest podpinana para kluczy EC2; dostęp administracyjny przez `aws ssm start-session --target <app_instance_id>`. Job deploy oparty na SSH wymaga więc otwarcia `ssh_allowed_cidrs` dla runnera i dodania klucza publicznego CI do `~ec2-user/.ssh/authorized_keys`.
- `DATABASE_URL` składasz z `db_endpoint` i hasła z sekretu `db_master_user_secret_arn` (rola instancji może czytać tylko ten sekret). Weryfikacja TLS działa jak w [3.4](#34-connection-string).
- Zmiany w `infra/**` uruchamiają w CI joby `infra:validate` i `infra:checkov`.

---

## Faza 8: S3 (Przechowywanie plików)

### 8.1 Tworzenie bucketa

```bash
aws s3api create-bucket \
  --bucket assetfolio-assets \
  --region eu-central-1 \
  --create-bucket-configuration LocationConstraint=eu-central-1

# Zablokuj publiczny dostęp
aws s3api put-public-access-block \
  --bucket assetfolio-assets \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

### 8.2 Polityka IAM dla API

Rozszerz politykę użytkownika aplikacji (lub roli EC2) o dostęp do S3:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3AssetAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::assetfolio-assets",
        "arn:aws:s3:::assetfolio-assets/*"
      ]
    }
  ]
}
```

### 8.3 Moduł NestJS — serwis S3

Zainstaluj SDK:

```bash
pnpm --filter api add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

Przykładowy serwis:

```typescript
import { Injectable } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService {
  private s3: S3Client;
  private bucket = 'assetfolio-assets';

  constructor() {
    this.s3 = new S3Client({ region: process.env.AWS_REGION || 'eu-central-1' });
  }

  async uploadFile(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return key;
  }

  async getPresignedDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn },
    );
  }

  async getPresignedUploadUrl(key: string, contentType: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.s3,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn },
    );
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}
```

### 8.4 Presigned URL-e — jak to działa

Presigned URL to podpisany link ważny przez określony czas, który umożliwia klientowi bezpośredni upload/download pliku z S3 bez przechodzenia przez serwer API:

1. Klient żąda URL do uploadu: `POST /api/storage/upload-url`
2. API generuje presigned URL (ważny np. 1 godzinę) i zwraca go klientowi
3. Klient uploaduje plik bezpośrednio do S3 za pomocą `PUT` na ten URL
4. API nie musi obsługiwać transferu pliku — oszczędza pamięć i przepustowość

### 8.5 Darmowy tier S3

- 5 GB przechowywania
- 20 000 żądań GET
- 2 000 żądań PUT
- 15 GB transferu wychodzącego/mies.

Przez 12 miesięcy od założenia konta.

---

## Faza 9: CloudFront (Opcjonalny — dla zasobów S3)

CloudFront to CDN od AWS. Główna aplikacja jest obsługiwana przez Cloudflare, ale dla plików z S3 CloudFront może być przydatny.

### 9.1 Origin Access Control (OAC)

```bash
aws cloudfront create-origin-access-control \
  --origin-access-control-config '{
    "Name": "assetfolio-s3-oac",
    "OriginAccessControlOriginType": "s3",
    "SigningBehavior": "always",
    "SigningProtocol": "sigv4"
  }'
```

### 9.2 Tworzenie dystrybucji

```bash
aws cloudfront create-distribution \
  --distribution-config '{
    "CallerReference": "assetfolio-assets-2026",
    "Origins": {
      "Quantity": 1,
      "Items": [
        {
          "Id": "S3-assetfolio-assets",
          "DomainName": "assetfolio-assets.s3.eu-central-1.amazonaws.com",
          "S3OriginConfig": {
            "OriginAccessIdentity": ""
          },
          "OriginAccessControlId": "<OAC-ID-z-poprzedniego-kroku>"
        }
      ]
    },
    "DefaultCacheBehavior": {
      "TargetOriginId": "S3-assetfolio-assets",
      "ViewerProtocolPolicy": "redirect-to-https",
      "AllowedMethods": {
        "Quantity": 2,
        "Items": ["GET", "HEAD"]
      },
      "ForwardedValues": {
        "QueryString": false,
        "Cookies": { "Forward": "none" }
      },
      "MinTTL": 86400,
      "DefaultTTL": 604800,
      "MaxTTL": 31536000
    },
    "Enabled": true,
    "Comment": "Assetfolio static assets"
  }'
```

### 9.3 Polityka bucketa S3 — pozwól CloudFront

```bash
aws s3api put-bucket-policy \
  --bucket assetfolio-assets \
  --policy '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Sid": "AllowCloudFrontOAC",
        "Effect": "Allow",
        "Principal": {
          "Service": "cloudfront.amazonaws.com"
        },
        "Action": "s3:GetObject",
        "Resource": "arn:aws:s3:::assetfolio-assets/*",
        "Condition": {
          "StringEquals": {
            "AWS:SourceArn": "arn:aws:cloudfront::<ACCOUNT-ID>:distribution/<DISTRIBUTION-ID>"
          }
        }
      }
    ]
  }'
```

### 9.4 Użycie

Po wdrożeniu dystrybucji (kilka–kilkanaście minut) pliki serwuj pod adresem CloudFront, np.:

```
https://d1234567890ab.cloudfront.net/uploads/avatar.jpg
```

### 9.5 Darmowy tier CloudFront (zwykle 12 miesięcy od konta)

Zgodnie z aktualnymi warunkami AWS dla nowych kont (sprawdź **Billing → Free Tier**):

- **1 TB** transferu wychodzącego/mies.
- **10 mln** żądań HTTP/HTTPS/mies.

W konfiguracji dystrybucji ustaw **`PriceClass_100`** (USA + Europa), żeby uniknąć droższych lokalizacji brzegowych podczas nauki — tak jak w angielskim `DEPLOYMENT.md`, faza 9.

---

## Faza 10: DynamoDB

### 10.1 Przypadek użycia

DynamoDB użyjemy do przechowywania **logów aktywności** (audit log) — kto, kiedy i co zrobił w aplikacji:
- Utworzenie portfela
- Dodanie/usunięcie aktywa
- Logowanie/wylogowanie
- Zmiany ustawień

### 10.2 Projektowanie tabeli

| Atrybut | Typ | Rola |
|---------|-----|------|
| `userId` | String | Partition Key (PK) |
| `timestamp#action` | String | Sort Key (SK) — np. `2026-03-05T12:00:00Z#PORTFOLIO_CREATED` |
| `action` | String | Typ akcji |
| `details` | Map | Szczegóły akcji (JSON) |
| `ip` | String | Adres IP |

GSI (Global Secondary Index) — `ActivityByType`:
- PK: `action` — pozwala wyszukiwać po typie aktywności
- SK: `timestamp#action`

### 10.3 Tworzenie tabeli

```bash
aws dynamodb create-table \
  --table-name assetfolio-activity \
  --attribute-definitions \
    AttributeName=userId,AttributeType=S \
    AttributeName=timestampAction,AttributeType=S \
    AttributeName=action,AttributeType=S \
  --key-schema \
    AttributeName=userId,KeyType=HASH \
    AttributeName=timestampAction,KeyType=RANGE \
  --global-secondary-indexes '[
    {
      "IndexName": "ActivityByType",
      "KeySchema": [
        {"AttributeName": "action", "KeyType": "HASH"},
        {"AttributeName": "timestampAction", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"},
      "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
    }
  ]' \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
  --region eu-central-1
```

### 10.4 Moduł NestJS — serwis DynamoDB

Zainstaluj SDK:

```bash
pnpm --filter api add @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
```

Przykładowy serwis:

```typescript
import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';

interface ActivityLog {
  userId: string;
  action: string;
  details?: Record<string, unknown>;
  ip?: string;
}

@Injectable()
export class ActivityService {
  private docClient: DynamoDBDocumentClient;
  private tableName = 'assetfolio-activity';

  constructor() {
    const client = new DynamoDBClient({
      region: process.env.AWS_REGION || 'eu-central-1',
      ...(process.env.DYNAMODB_ENDPOINT && {
        endpoint: process.env.DYNAMODB_ENDPOINT,
      }),
    });
    this.docClient = DynamoDBDocumentClient.from(client);
  }

  async log(activity: ActivityLog): Promise<void> {
    const timestamp = new Date().toISOString();
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          userId: activity.userId,
          timestampAction: `${timestamp}#${activity.action}`,
          action: activity.action,
          details: activity.details || {},
          ip: activity.ip || 'unknown',
          createdAt: timestamp,
        },
      }),
    );
  }

  async getUserActivity(userId: string, limit = 50) {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'userId = :uid',
        ExpressionAttributeValues: { ':uid': userId },
        ScanIndexForward: false,
        Limit: limit,
      }),
    );
    return result.Items || [];
  }

  async getActivityByType(action: string, limit = 50) {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'ActivityByType',
        KeyConditionExpression: 'action = :act',
        ExpressionAttributeValues: { ':act': action },
        ScanIndexForward: false,
        Limit: limit,
      }),
    );
    return result.Items || [];
  }
}
```

### 10.5 Lokalne testowanie z dynamodb-local

Projekt już posiada DynamoDB Local w `docker-compose.yml` (port 8000). W `.env` dodaj:

```env
DYNAMODB_ENDPOINT=http://localhost:8000
```

W produkcji na AWS nie ustawiaj `DYNAMODB_ENDPOINT` — SDK automatycznie użyje endpointu regionu.

### 10.6 Darmowy tier DynamoDB

Bezterminowy (nie kończy się po 12 miesiącach) m.in.:
- **25 GB** przechowywania
- **25 RCU** i **25 WCU** w trybie provisioned (jeśli z niego korzystasz)
- **200 mln** jednostek odczytu DynamoDB Streams na miesiąc

Tryb **on-demand** ma osobne progi — sprawdź **Billing → Free Tier** dla swojego konta (jak w angielskim `DEPLOYMENT.md`, faza 10.6).

---

## Faza 11: Lambda

### 11.1 Przypadek 1: Odświeżanie cache cen (EventBridge cron)

Lambda co 5 minut pobiera ceny i zapisuje w Redis/DynamoDB, aby API nie musiało czekać na zewnętrzne API.

#### Tworzenie funkcji

```bash
mkdir -p lambda/price-refresher
cd lambda/price-refresher
npm init -y
npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
```

Plik `index.mjs`:

```javascript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: process.env.AWS_REGION }),
);

export const handler = async (event) => {
  console.log('Odświeżanie cache cen...');

  const symbols = ['AAPL', 'GOOGL', 'MSFT', 'BTC', 'ETH'];

  for (const symbol of symbols) {
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`,
      );
      const data = await response.json();

      await client.send(
        new PutCommand({
          TableName: 'assetfolio-price-cache',
          Item: {
            symbol,
            price: data.c,
            updatedAt: new Date().toISOString(),
            ttl: Math.floor(Date.now() / 1000) + 600,
          },
        }),
      );
      console.log(`Zaktualizowano cenę ${symbol}: ${data.c}`);
    } catch (err) {
      console.error(`Błąd dla ${symbol}:`, err.message);
    }
  }

  return { statusCode: 200, body: 'Cache odświeżony' };
};
```

#### Pakowanie i wdrożenie

```bash
cd lambda/price-refresher
zip -r function.zip index.mjs node_modules

# Utwórz rolę IAM dla Lambda
aws iam create-role \
  --role-name assetfolio-lambda-role \
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": {"Service": "lambda.amazonaws.com"},
      "Action": "sts:AssumeRole"
    }]
  }'

aws iam attach-role-policy \
  --role-name assetfolio-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws iam attach-role-policy \
  --role-name assetfolio-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess

# Poczekaj ~10s na propagację roli, potem:
ROLE_ARN=$(aws iam get-role --role-name assetfolio-lambda-role --query 'Role.Arn' --output text)

aws lambda create-function \
  --function-name assetfolio-price-refresher \
  --runtime nodejs22.x \
  --handler index.handler \
  --role $ROLE_ARN \
  --zip-file fileb://function.zip \
  --timeout 60 \
  --memory-size 128 \
  --environment "Variables={FINNHUB_API_KEY=twoj-klucz,AWS_REGION=eu-central-1}"
```

#### EventBridge — harmonogram co 5 minut

```bash
aws events put-rule \
  --name assetfolio-price-refresh-schedule \
  --schedule-expression "rate(5 minutes)"

aws lambda add-permission \
  --function-name assetfolio-price-refresher \
  --statement-id eventbridge-invoke \
  --action lambda:InvokeFunction \
  --principal events.amazonaws.com \
  --source-arn $(aws events describe-rule --name assetfolio-price-refresh-schedule --query 'Arn' --output text)

LAMBDA_ARN=$(aws lambda get-function --function-name assetfolio-price-refresher --query 'Configuration.FunctionArn' --output text)

aws events put-targets \
  --rule assetfolio-price-refresh-schedule \
  --targets "Id=1,Arn=$LAMBDA_ARN"
```

### 11.2 Przypadek 2: Generowanie miniaturek po uploadzie S3

```javascript
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({ region: process.env.AWS_REGION });

export const handler = async (event) => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    if (key.startsWith('thumbnails/')) continue;

    console.log(`Generowanie miniatury dla: ${key}`);

    const original = await s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );

    // W rzeczywistej aplikacji użyj sharp do zmiany rozmiaru
    // npm install sharp (wymaga warstwy Lambda z bibliotekami natywnymi)
    const thumbnailKey = `thumbnails/${key}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: thumbnailKey,
        Body: await original.Body.transformToByteArray(),
        ContentType: original.ContentType,
      }),
    );

    console.log(`Miniatura zapisana: ${thumbnailKey}`);
  }
};
```

### 11.3 Przypadek 3: Konsumer wiadomości SQS

Omówiony szczegółowo w fazie 12 (SNS + SQS).

### 11.4 Wdrożenie z AWS SAM (jak w DEPLOYMENT.md)

Alternatywa dla ręcznego zip + CLI: **AWS SAM** — ten sam szablon co w wersji angielskiej.

Zainstaluj [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), potem:

```bash
mkdir -p infra/lambda/pricing-cache-refresh
mkdir -p infra/lambda/s3-thumbnail
```

`infra/lambda/pricing-cache-refresh/index.mjs` — uproszczony handler (Redis/Fetch), jak w angielskiej fazie 11.3.

`infra/lambda/s3-thumbnail/index.mjs` — obsługa zdarzeń S3, jak w angielskiej fazie 11.4.

`infra/lambda/template.yaml`:

```yaml
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: Assetfolio Lambda Functions

Globals:
  Function:
    Runtime: nodejs22.x
    Timeout: 30
    MemorySize: 256
    Environment:
      Variables:
        AWS_REGION_CUSTOM: eu-central-1

Resources:
  PricingCacheRefresh:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: assetfolio-pricing-cache-refresh
      CodeUri: pricing-cache-refresh/
      Handler: index.handler
      Environment:
        Variables:
          FINNHUB_API_KEY: !Ref FinnhubApiKey
      Events:
        ScheduleEvent:
          Type: Schedule
          Properties:
            Schedule: rate(5 minutes)
            Enabled: true

  S3Thumbnail:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: assetfolio-s3-thumbnail
      CodeUri: s3-thumbnail/
      Handler: index.handler
      Policies:
        - S3CrudPolicy:
            BucketName: assetfolio-assets
      Events:
        S3Event:
          Type: S3
          Properties:
            Bucket: !Ref AssetsBucket
            Events: s3:ObjectCreated:*
            Filter:
              S3Key:
                Rules:
                  - Name: prefix
                    Value: uploads/

  AssetsBucket:
    Type: AWS::S3::Bucket
    Properties:
      BucketName: assetfolio-assets

Parameters:
  FinnhubApiKey:
    Type: String
    NoEcho: true
```

Wdrożenie:

```bash
cd infra/lambda
sam build
sam deploy --guided
# Stack: assetfolio-lambda, region: eu-central-1, potwierdź tworzenie ról IAM
```

### 11.5 Darmowy tier Lambda

Bezterminowe darmowe limity:
- 1 000 000 żądań/mies.
- 400 000 GB-sekund/mies. (np. 128 MB × 3 200 000 sekund)

---

## Faza 12: SNS + SQS (Architektura zdarzeniowa)

### 12.1 Koncepcja

Architektura oparta na zdarzeniach (event-driven):
1. API publikuje zdarzenie do **SNS** (topik)
2. SNS rozsyła (fan-out) wiadomość do jednej lub wielu kolejek **SQS**
3. Funkcje **Lambda** konsumują wiadomości z SQS

Przykładowe zdarzenia:
- `PORTFOLIO_CREATED` — nowy portfel
- `ASSET_ADDED` — nowe aktywo dodane
- `ASSET_REMOVED` — aktywo usunięte
- `PRICE_ALERT_TRIGGERED` — osiągnięto próg cenowy

### 12.2 Tworzenie topiku SNS

```bash
SNS_ARN=$(aws sns create-topic \
  --name assetfolio-events \
  --query 'TopicArn' --output text)

echo "SNS Topic ARN: $SNS_ARN"
```

### 12.3 Tworzenie kolejki SQS z dead-letter queue

Dead-letter queue (DLQ) przechowuje wiadomości, które nie mogły być przetworzone po kilku próbach:

```bash
# Dead-letter queue
DLQ_URL=$(aws sqs create-queue \
  --queue-name assetfolio-events-dlq \
  --query 'QueueUrl' --output text)

DLQ_ARN=$(aws sqs get-queue-attributes \
  --queue-url $DLQ_URL \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' --output text)

# Główna kolejka z DLQ
QUEUE_URL=$(aws sqs create-queue \
  --queue-name assetfolio-events-queue \
  --attributes '{
    "RedrivePolicy": "{\"deadLetterTargetArn\":\"'$DLQ_ARN'\",\"maxReceiveCount\":\"3\"}",
    "VisibilityTimeout": "60"
  }' \
  --query 'QueueUrl' --output text)

QUEUE_ARN=$(aws sqs get-queue-attributes \
  --queue-url $QUEUE_URL \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' --output text)
```

### 12.4 Subskrypcja SQS na topik SNS

```bash
# Pozwól SNS wysyłać wiadomości do SQS
aws sqs set-queue-attributes \
  --queue-url $QUEUE_URL \
  --attributes '{
    "Policy": "{\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"sns.amazonaws.com\"},\"Action\":\"sqs:SendMessage\",\"Resource\":\"'$QUEUE_ARN'\",\"Condition\":{\"ArnEquals\":{\"aws:SourceArn\":\"'$SNS_ARN'\"}}}]}"
  }'

# Utwórz subskrypcję
aws sns subscribe \
  --topic-arn $SNS_ARN \
  --protocol sqs \
  --notification-endpoint $QUEUE_ARN
```

### 12.5 Publikowanie z NestJS

```bash
pnpm --filter api add @aws-sdk/client-sns
```

```typescript
import { Injectable } from '@nestjs/common';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

@Injectable()
export class EventsService {
  private sns: SNSClient;
  private topicArn = process.env.SNS_TOPIC_ARN;

  constructor() {
    this.sns = new SNSClient({
      region: process.env.AWS_REGION || 'eu-central-1',
    });
  }

  async publish(eventType: string, payload: Record<string, unknown>): Promise<void> {
    if (!this.topicArn) return;

    await this.sns.send(
      new PublishCommand({
        TopicArn: this.topicArn,
        Message: JSON.stringify({
          eventType,
          payload,
          timestamp: new Date().toISOString(),
        }),
        MessageAttributes: {
          eventType: {
            DataType: 'String',
            StringValue: eventType,
          },
        },
      }),
    );
  }
}
```

Użycie w serwisie portfeli:

```typescript
@Injectable()
export class PortfoliosService {
  constructor(
    private prisma: PrismaService,
    private events: EventsService,
  ) {}

  async create(userId: string, data: CreatePortfolioDto) {
    const portfolio = await this.prisma.portfolio.create({
      data: { ...data, userId },
    });

    await this.events.publish('PORTFOLIO_CREATED', {
      portfolioId: portfolio.id,
      userId,
      name: portfolio.name,
    });

    return portfolio;
  }
}
```

### 12.6 Polityka filtrów (Filter Policy) na subskrypcji SNS

Aby do kolejki trafiały tylko wybrane zdarzenia (zgodnie z atrybutem `eventType` w `MessageAttributes`), ustaw filtr na subskrypcji SQS:

```bash
SUBSCRIPTION_ARN=$(aws sns list-subscriptions-by-topic \
  --topic-arn "$SNS_ARN" \
  --query "Subscriptions[?Endpoint=='$QUEUE_ARN'].SubscriptionArn" --output text)

aws sns set-subscription-attributes \
  --subscription-arn "$SUBSCRIPTION_ARN" \
  --attribute-name FilterPolicy \
  --attribute-value '{"eventType": ["PORTFOLIO_CREATED", "ASSET_ADDED", "USER_REGISTERED"]}'
```

### 12.7 Lambda jako konsument SQS

```bash
# Utwórz mapping źródła zdarzeń
aws lambda create-event-source-mapping \
  --function-name assetfolio-event-processor \
  --event-source-arn $QUEUE_ARN \
  --batch-size 10
```

Przykładowa Lambda:

```javascript
export const handler = async (event) => {
  for (const record of event.Records) {
    const snsMessage = JSON.parse(record.body);
    const eventData = JSON.parse(snsMessage.Message);

    console.log(`Przetwarzanie zdarzenia: ${eventData.eventType}`);

    switch (eventData.eventType) {
      case 'PORTFOLIO_CREATED':
        console.log(`Nowy portfel: ${eventData.payload.name}`);
        break;
      case 'ASSET_ADDED':
        console.log(`Nowe aktywo: ${eventData.payload.symbol}`);
        break;
      default:
        console.log('Nieznany typ zdarzenia:', eventData.eventType);
    }
  }
};
```

### 12.8 Darmowy tier

Bezterminowe limity:
- **SNS**: 1 000 000 publikacji/mies.
- **SQS**: 1 000 000 żądań/mies.

---

## Faza 13: GraphQL

### 13.1 Instalacja

```bash
pnpm --filter api add @nestjs/graphql @nestjs/apollo @apollo/server graphql
```

### 13.2 Konfiguracja w AppModule

```typescript
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      playground: process.env.NODE_ENV !== 'production',
      path: '/graphql',
    }),
    // ... inne moduły
  ],
})
export class AppModule {}
```

### 13.3 Przykładowy resolver — portfele

Podejście code-first — schemat generowany z klas TypeScript:

```typescript
import { ObjectType, Field, ID, Float } from '@nestjs/graphql';

@ObjectType()
export class PortfolioType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float)
  totalValue: number;

  @Field(() => [AssetType])
  assets: AssetType[];

  @Field()
  createdAt: Date;
}

@ObjectType()
export class AssetType {
  @Field(() => ID)
  id: string;

  @Field()
  symbol: string;

  @Field()
  type: string;

  @Field(() => Float)
  quantity: number;

  @Field(() => Float, { nullable: true })
  currentPrice?: number;
}
```

Resolver:

```typescript
import { Resolver, Query, Args, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Resolver(() => PortfolioType)
export class PortfoliosResolver {
  constructor(private portfoliosService: PortfoliosService) {}

  @Query(() => [PortfolioType], { name: 'portfolios' })
  @UseGuards(GqlAuthGuard)
  async getPortfolios(@CurrentUser() user: { sub: string }) {
    return this.portfoliosService.findAll(user.sub);
  }

  @Query(() => PortfolioType, { name: 'portfolio' })
  @UseGuards(GqlAuthGuard)
  async getPortfolio(
    @Args('id') id: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.portfoliosService.findOne(id, user.sub);
  }

  @Mutation(() => PortfolioType)
  @UseGuards(GqlAuthGuard)
  async createPortfolio(
    @Args('name') name: string,
    @Args('description', { nullable: true }) description: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.portfoliosService.create(user.sub, { name, description });
  }
}
```

### 13.4 Playground

Po uruchomieniu API, playground GraphQL będzie dostępny pod adresem:

```
http://localhost:4000/graphql
```

Przykładowe zapytanie:

```graphql
query {
  portfolios {
    id
    name
    totalValue
    assets {
      symbol
      type
      quantity
      currentPrice
    }
  }
}
```

### 13.5 Współistnienie z REST API

GraphQL i REST działają równolegle:
- REST: `GET /api/portfolios` — bez zmian
- GraphQL: `POST /graphql` — nowy endpoint

Oba korzystają z tych samych serwisów (PortfoliosService, AssetsService), więc logika biznesowa nie jest duplikowana.

### 13.6 Po stronie klienta — Apollo Client

```bash
pnpm --filter client add @apollo/client graphql
```

```typescript
import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';

const httpLink = createHttpLink({
  uri: `${process.env.NEXT_PUBLIC_API_URL}/graphql`,
  credentials: 'include',
});

export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
});
```

Użycie:

```typescript
import { gql, useQuery } from '@apollo/client';

const GET_PORTFOLIOS = gql`
  query GetPortfolios {
    portfolios {
      id
      name
      totalValue
    }
  }
`;

function PortfolioList() {
  const { data, loading, error } = useQuery(GET_PORTFOLIOS);

  if (loading) return <div>Ładowanie...</div>;
  if (error) return <div>Błąd: {error.message}</div>;

  return (
    <ul>
      {data.portfolios.map((p) => (
        <li key={p.id}>{p.name} — ${p.totalValue}</li>
      ))}
    </ul>
  );
}
```

---

## Faza 14: Redis (Zaawansowane wzorce)

Projekt już używa Redis do cache'owania cen z wzorcem stale-while-revalidate. Poniżej ta sama kolejność tematów co w angielskim `DEPLOYMENT.md` (faza 14).

### 14.1 Rate limiting (okno przesuwne)

`apps/api/src/common/rate-limiter.service.ts` — sliding window z `ZSET`:

```typescript
import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RateLimiterService {
  constructor(private readonly redis: Redis) {}

  async isAllowed(
    key: string,
    maxRequests: number,
    windowSeconds: number,
  ): Promise<{ allowed: boolean; remaining: number; retryAfter?: number }> {
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;
    const redisKey = `ratelimit:${key}`;

    const pipeline = this.redis.pipeline();
    pipeline.zremrangebyscore(redisKey, 0, windowStart);
    pipeline.zadd(redisKey, now.toString(), `${now}:${Math.random()}`);
    pipeline.zcard(redisKey);
    pipeline.expire(redisKey, windowSeconds);

    const results = await pipeline.exec();
    const count = results![2][1] as number;

    if (count > maxRequests) {
      const oldestInWindow = await this.redis.zrange(redisKey, 0, 0, 'WITHSCORES');
      const retryAfter = oldestInWindow.length >= 2
        ? Math.ceil((parseInt(oldestInWindow[1]) + windowSeconds * 1000 - now) / 1000)
        : windowSeconds;

      return { allowed: false, remaining: 0, retryAfter };
    }

    return { allowed: true, remaining: maxRequests - count };
  }
}
```

### 14.2 Pub/Sub — powiadomienia w czasie rzeczywistym

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class PubSubService implements OnModuleInit {
  private publisher: Redis;
  private subscriber: Redis;

  constructor() {
    const config = { host: process.env.REDIS_HOST, port: 6379 };
    this.publisher = new Redis(config);
    this.subscriber = new Redis(config);
  }

  async onModuleInit() {
    await this.subscriber.subscribe('portfolio:update', 'price:update');

    this.subscriber.on('message', (channel, message) => {
      const data = JSON.parse(message);
      console.log(`[${channel}]`, data);
      // WebSocket / SSE — według potrzeb
    });
  }

  async publish(channel: string, data: Record<string, unknown>) {
    await this.publisher.publish(channel, JSON.stringify(data));
  }
}
```

### 14.3 Leaderboard — ranking portfeli (sorted sets)

```typescript
async updatePortfolioScore(portfolioId: string, returnPercent: number) {
  await this.redis.zadd('leaderboard:returns', returnPercent, portfolioId);
}

async getTopPortfolios(limit = 10) {
  return this.redis.zrevrange('leaderboard:returns', 0, limit - 1, 'WITHSCORES');
}
```

### 14.4 Session store

```typescript
async setSession(sessionId: string, data: Record<string, unknown>, ttl = 3600) {
  await this.redis.set(
    `session:${sessionId}`,
    JSON.stringify(data),
    'EX',
    ttl,
  );
}

async getSession(sessionId: string) {
  const data = await this.redis.get(`session:${sessionId}`);
  return data ? JSON.parse(data) : null;
}
```

### 14.5 Uwaga produkcyjna (Redis na EC2)

Na EC2 Redis działa jako kontener Docker (`docker-compose.ec2.yml`). **Nie używaj AWS ElastiCache** w tym scenariuszu — brak darmowego tieru (~$13/mies. w górę). Kontener z `appendonly yes` wystarczy na jeden serwer.

---

## Faza 15: Kubernetes

### 15.1 Nauka lokalna — minikube

Kubernetes (k8s) to system orkiestracji kontenerów. Zacznij od nauki na lokalnej maszynie:

```bash
# Instalacja minikube (macOS/Linux)
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Windows (winget)
winget install Kubernetes.minikube

# Instalacja kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install kubectl /usr/local/bin/kubectl

# Uruchom klaster
minikube start --memory=4096 --cpus=2

# Sprawdź
kubectl cluster-info
kubectl get nodes
```

### 15.2 Struktura katalogów manifestów

Jak w angielskim przewodniku — logiczny układ plików:

```
k8s/
├── namespace.yaml
├── configmap.yaml
├── secrets.yaml
├── api/
│   ├── deployment.yaml
│   └── service.yaml
├── client/
│   ├── deployment.yaml
│   └── service.yaml
├── redis/
│   ├── deployment.yaml
│   └── service.yaml
├── ingress.yaml
└── hpa.yaml
```

(W repozytorium możesz trzymać pojedyncze pliki zgodnie z poniższymi sekcjami — ważna jest spójność ścieżek w `kubectl apply`.)

### 15.3 Namespace

```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: assetfolio
```

```bash
kubectl apply -f k8s/namespace.yaml
```

### 15.4 ConfigMap i Secrets

```yaml
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: assetfolio-config
  namespace: assetfolio
data:
  NODE_ENV: "production"
  API_PORT: "4000"
  REDIS_HOST: "redis-service"
  REDIS_PORT: "6379"
  CORS_ORIGIN: "https://assetfolio.pl"
```

Sekrety (w base64):

```bash
# Kodowanie wartości
echo -n 'BardzoSilneHaslo123!' | base64
# Wynik: QmFyZHpvU2lsbmVIYXNsbzEyMyE=
```

```yaml
# k8s/secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: assetfolio-secrets
  namespace: assetfolio
type: Opaque
data:
  DATABASE_URL: cG9zdGdyZXNxbDovL2Fzc2V0Zm9saW9fYWRtaW46aGFzbG9AcmRzLWVuZHBvaW50OjU0MzIvYXNzZXRmb2xpbw==
  AWS_COGNITO_USER_POOL_ID: ZXUtY2VudHJhbC0xX1hYWFhYWA==
  AWS_COGNITO_CLIENT_ID: eHh4eHh4eHh4eHh4eHh4eA==
  FINNHUB_API_KEY: dHdvai1rbHVjeg==
  COINGECKO_API_KEY: dHdvai1rbHVjeg==
```

```bash
kubectl apply -f k8s/secrets.yaml
```

### 15.5 Deployment — API

```yaml
# k8s/api-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: assetfolio
  labels:
    app: api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: registry.gitlab.com/twoj-uzytkownik/assetfolio/api:latest
          ports:
            - containerPort: 4000
          envFrom:
            - configMapRef:
                name: assetfolio-config
            - secretRef:
                name: assetfolio-secrets
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "512Mi"
              cpu: "500m"
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 4000
            initialDelaySeconds: 10
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /health/live
              port: 4000
            initialDelaySeconds: 30
            periodSeconds: 10
```

### 15.6 Deployment — Klient

```yaml
# k8s/client-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: client
  namespace: assetfolio
  labels:
    app: client
spec:
  replicas: 2
  selector:
    matchLabels:
      app: client
  template:
    metadata:
      labels:
        app: client
    spec:
      containers:
        - name: client
          image: registry.gitlab.com/twoj-uzytkownik/assetfolio/client:latest
          ports:
            - containerPort: 3000
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "512Mi"
              cpu: "500m"
          readinessProbe:
            httpGet:
              path: /
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 5
```

### 15.7 Deployment — Redis

```yaml
# k8s/redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: assetfolio
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
        - name: redis
          image: redis:7-alpine
          command: ["redis-server", "--appendonly", "yes", "--maxmemory", "256mb", "--maxmemory-policy", "allkeys-lru"]
          ports:
            - containerPort: 6379
          volumeMounts:
            - name: redis-data
              mountPath: /data
          resources:
            requests:
              memory: "64Mi"
              cpu: "50m"
            limits:
              memory: "256Mi"
              cpu: "200m"
      volumes:
        - name: redis-data
          emptyDir: {}
```

### 15.8 Serwisy (Services)

```yaml
# k8s/services.yaml
apiVersion: v1
kind: Service
metadata:
  name: api-service
  namespace: assetfolio
spec:
  selector:
    app: api
  ports:
    - port: 4000
      targetPort: 4000
  type: ClusterIP
---
apiVersion: v1
kind: Service
metadata:
  name: client-service
  namespace: assetfolio
spec:
  selector:
    app: client
  ports:
    - port: 3000
      targetPort: 3000
  type: ClusterIP
---
apiVersion: v1
kind: Service
metadata:
  name: redis-service
  namespace: assetfolio
spec:
  selector:
    app: redis
  ports:
    - port: 6379
      targetPort: 6379
  type: ClusterIP
```

### 15.9 Ingress

```yaml
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: assetfolio-ingress
  namespace: assetfolio
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: "10m"
spec:
  ingressClassName: nginx
  rules:
    - host: assetfolio.pl
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: client-service
                port:
                  number: 3000
    - host: api.assetfolio.pl
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: api-service
                port:
                  number: 4000
```

### 15.10 HPA (Horizontal Pod Autoscaler)

Automatyczne skalowanie w zależności od obciążenia CPU:

```yaml
# k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-hpa
  namespace: assetfolio
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 1
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: client-hpa
  namespace: assetfolio
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: client
  minReplicas: 1
  maxReplicas: 3
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

### 15.11 Wdrożenie wszystkich zasobów

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/redis-deployment.yaml
kubectl apply -f k8s/services.yaml
kubectl apply -f k8s/api-deployment.yaml
kubectl apply -f k8s/client-deployment.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml

# Sprawdź status
kubectl get all -n assetfolio
kubectl get pods -n assetfolio
kubectl get ingress -n assetfolio
```

### 15.12 Na AWS: k3s na EC2 (NIE EKS!)

**EKS** (Elastic Kubernetes Service) kosztuje **$72/mies.** za sam klaster — zdecydowanie za drogo na darmowy tier!

Zamiast tego użyj **k3s** — lekkiej dystrybucji Kubernetes, która działa na jednej instancji EC2:

```bash
# Na instancji EC2 (zalogowany przez SSH)
curl -sfL https://get.k3s.io | sh -

# Sprawdź status
sudo k3s kubectl get nodes

# Ustaw kubeconfig dla zwykłego kubectl
mkdir -p ~/.kube
sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
sudo chown ubuntu:ubuntu ~/.kube/config

kubectl get nodes
```

k3s zawiera:
- Serwer Kubernetes
- Wbudowany containerd (zamiast Docker)
- Ingress controller (Traefik)
- CoreDNS
- Load Balancer (ServiceLB)

To wszystko w jednym binarnym pliku ~70 MB!

### 15.13 Migracja z Docker Compose na Kubernetes

Krok po kroku:

1. **Zatrzymaj Docker Compose** na EC2:
   ```bash
   docker compose -f docker-compose.ec2.yml --env-file .env.production down
   ```

2. **Skopiuj manifesty k8s** na EC2:
   ```bash
   scp -i assetfolio-key.pem -r k8s/ ubuntu@<ELASTIC_IP>:/home/ubuntu/assetfolio/k8s/
   ```

3. **Wdroż na k3s**:
   ```bash
   kubectl apply -f k8s/
   ```

4. **Sprawdź** czy pody działają:
   ```bash
   kubectl get pods -n assetfolio -w
   ```

### 15.14 Sealed Secrets

Sekrety Kubernetes są przechowywane w base64 (nie szyfrowane!). Do bezpiecznego przechowywania w repozytorium Git użyj Sealed Secrets:

```bash
# Instalacja kontrolera
kubectl apply -f https://github.com/bitnami-labs/sealed-secrets/releases/latest/download/controller.yaml

# Instalacja kubeseal CLI
brew install kubeseal   # macOS
# lub
wget https://github.com/bitnami-labs/sealed-secrets/releases/latest/download/kubeseal-linux-amd64 -O kubeseal
sudo install kubeseal /usr/local/bin/kubeseal

# Zaszyfruj sekret
kubeseal --format yaml < k8s/secrets.yaml > k8s/sealed-secrets.yaml
```

Plik `sealed-secrets.yaml` można bezpiecznie commitować do repozytorium Git — jest zaszyfrowany kluczem publicznym klastra.

---

## Rozwiązywanie problemów

### Docker: Błąd budowania obrazu

**Problem:** `pnpm install --frozen-lockfile` kończy się błędem (`ERR_PNPM_FROZEN_LOCKFILE`).

**Rozwiązanie:** Wygeneruj lockfile lokalnie i zcommituj:

```bash
pnpm install
git add pnpm-lock.yaml
git commit -m "Aktualizacja lockfile"
```

**Problem:** `prisma generate` w Dockerfile nie znajduje `schema.prisma`.

**Rozwiązanie:** Upewnij się, że w Dockerfile krok `COPY . .` jest **przed** `prisma generate` i że katalog `prisma/` nie jest w `.dockerignore`.

### Docker: Kontener nie startuje

```bash
# Sprawdź logi kontenera
docker logs assetfolio-api
docker logs assetfolio-client

# Wejdź do kontenera
docker exec -it assetfolio-api sh

# Sprawdź zmienne środowiskowe
docker exec assetfolio-api env | grep DATABASE

# Historia HEALTHCHECK (status + wyniki ostatnich prób)
docker inspect --format '{{json .State.Health}}' assetfolio-api
```

Kontener `client` zostaje w stanie `Created`, dopóki `api` nie jest healthy (`depends_on: condition: service_healthy`) — najpierw napraw API.

**Częsty problem:** `Error: P1001: Can't reach database server`
- Sprawdź czy PostgreSQL/RDS jest uruchomiony
- Sprawdź `DATABASE_URL` — host w Docker to nazwa serwisu (`postgres`), na EC2 z RDS to endpoint RDS
- Sprawdź grupy zabezpieczeń — SG EC2 musi mieć dostęp do SG RDS na porcie 5432

### EC2: Brak połączenia SSH

```bash
# Sprawdź status instancji
aws ec2 describe-instance-status --instance-ids i-XXXXXXXXX

# Sprawdź Security Group — port 22 musi być otwarty
aws ec2 describe-security-groups --group-ids $SG_EC2

# Sprawdź czy klucz ma poprawne uprawnienia
chmod 400 assetfolio-key.pem
```

### RDS: Nie można się połączyć

- RDS jest w prywatnej podsieci — nie da się połączyć z internetu
- Połącz się z EC2 przez SSH, a stamtąd z RDS:
  ```bash
  # Z EC2:
  psql -h assetfolio-db.xxxx.eu-central-1.rds.amazonaws.com -U assetfolio_admin -d assetfolio
  ```
- Sprawdź czy SG RDS pozwala na ruch z SG EC2

### Cloudflare: Strona nie działa

- Sprawdź czy DNS propagowało się: `nslookup assetfolio.pl`
- Sprawdź czy Nginx na EC2 działa: `sudo systemctl status nginx`
- Sprawdź logi Nginx: `sudo tail -f /var/log/nginx/error.log`
- Upewnij się, że Elastic IP jest poprawnie skonfigurowany w rekordach DNS

### Cloudflare / SSL: błędy szyfrowania lub pętla przekierowań

- **Full (Strict)** wymaga ważnego certyfikatu na origin (np. Origin CA z Cloudflare).
- Tryb **Flexible** (HTTPS do użytkownika, HTTP do serwera) często powoduje konflikt z Nginx wymuszającym HTTPS — zostań przy **Full (Strict)** i certyfikacie na serwerze (faza 6).

### Cognito: zły URL po logowaniu

Po zmianie domeny zaktualizuj callback i sign-out URL w Cognito, przebuduj obraz klienta z poprawnym `NEXT_PUBLIC_APP_URL` i ustaw `AWS_COGNITO_DOMAIN` (domena hosted UI Cognito, nie aplikacji).

### Kontenery kończą pamięć (OOM) na małej instancji

Najczęstsza przyczyna to **`docker compose build` na t2.micro** (np. `docker-buildx`). Domyślna ścieżka: **budowa w GitLab CI, na EC2 tylko `pull` + `up`** (§ 5.7–5.8, faza 4). Dodatkowo: limity `deploy.resources.limits.memory` w Compose albo swap na EC2 (`fallocate` / `mkswap` / `swapon`).

### Kubernetes: Pod w stanie CrashLoopBackOff

```bash
# Sprawdź logi poda
kubectl logs <pod-name> -n assetfolio

# Opisz poda (zdarzenia, błędy konfiguracji)
kubectl describe pod <pod-name> -n assetfolio

# Sprawdź zasoby (czy nie brakuje CPU/RAM)
kubectl top pods -n assetfolio
```

### Prisma: Migracje nie działają

```bash
npx prisma migrate status
```

**Dryf migracji / „migration not found”:** w produkcji zwykle `npx prisma migrate resolve --applied <nazwa-migracji>` zamiast `reset`. `migrate reset` **kasuje dane** — tylko środowisko deweloperskie.

```bash
# Tylko dev:
npx prisma migrate reset

npx prisma generate
```

### Prisma: P3009 / „column already exists” (zmieniona historia migracji)

**Problem:** `prisma migrate deploy` kończy się błędem `P3009` (zapisana nieudana migracja) albo `column "..." already exists`. Typowa przyczyna: baza powstała ze **starszej historii migracji, której migracje później przemianowano/scalono** — schemat jest już poprawny, ale `_prisma_migrations` nie zna aktualnych nazw, więc Prisma próbuje zastosować je ponownie.

**Rozwiązanie** (w `apps/api` z `DATABASE_URL` wskazującym na tę bazę albo w kontenerze API na EC2):

```bash
# 1. Potwierdź, że baza zgadza się ze schematem – MUSI wypisać pustą migrację
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script

# 2. Tylko jeśli jest pusta: wyczyść nieudany wpis i oznacz migrację jako zastosowaną
npx prisma migrate resolve --rolled-back <nazwa-migracji>
npx prisma migrate resolve --applied <nazwa-migracji>

# 3. Weryfikacja
npx prisma migrate status
```

`<nazwa-migracji>` to nazwa katalogu w `apps/api/prisma/migrations/` (np. `20260402120000_cognito_sub_portfolio_asset`). Krok 2 powtórz dla każdej migracji, która już jest w schemacie. Jeśli krok 1 wypisze SQL, **nie** oznaczaj niczego jako zastosowanego — schemat naprawdę się różni; najpierw przejrzyj ten SQL. Na EC2:

```bash
docker compose -f docker-compose.ec2.yml --env-file .env.production run --rm \
  api sh -c "npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script"
```

### RDS: błędy weryfikacji certyfikatu

**Problem:** API kończy działanie przy starcie z `RDS CA bundle not found at "..."` albo połączenie zrywa błąd TLS, np. `self-signed certificate in certificate chain` / `unable to get local issuer certificate`.

**Rozwiązanie:**
- W Dockerze pakiet jest w `/etc/ssl/certs/rds-global-bundle.pem` — upewnij się, że działa aktualny obraz API (`pull`) i nie nadpisujesz `DB_SSL_CA_PATH`.
- Lokalnie na RDS: pobierz `https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem` i ustaw na niego `DB_SSL_CA_PATH`.
- Używaj standardowego endpointu `*.rds.amazonaws.com` w `DATABASE_URL` (własny CNAME lub IP nie pasuje do certyfikatu i nie jest rozpoznawany jako RDS).
- **Tylko awaryjnie:** `DB_SSL_REJECT_UNAUTHORIZED=false` w `.env.production` + `up -d --wait`. Usuń zaraz po naprawieniu przyczyny.

### API nie startuje: `AUTH_MODE=local is not allowed`

API uruchomiono z `AUTH_MODE=local` i `NODE_ENV=production`. Tryb local (demo-użytkownik, bez Cognito) służy tylko do developmentu — usuń `AUTH_MODE` (domyślnie `cognito`) ze środowiska produkcyjnego.

### CI: brak pipeline'u po pushu / błąd joba deploy

- **Brak pipeline'u po `git push` na `develop`** — to oczekiwane: `workflow:rules` dopuszczają tylko pipeline'y merge requestów i `master`. Otwórz merge request.
- **Pada job `security:*`** — odtwórz go lokalnie poleceniami z [4.4](#44-jak-działa-pipeline), napraw znalezisko (aktualizacja zależności/obrazu bazowego, usunięcie sekretu i jego rotacja), zamiast wyłączać job.
- **`deploy:production` pada na `up -d --wait`** — któryś kontener nie stał się healthy. Na EC2: `docker compose -f docker-compose.ec2.yml --env-file .env.production ps`, `docker logs assetfolio-api`, `curl -i http://localhost:4000/health/ready`.
- **`cd: ... No such file or directory`** — `APP_DIR` nie zgadza się z katalogiem na serwerze (Ubuntu: `/home/ubuntu/assetfolio`, Terraform/AL2023: `/home/ec2-user/assetfolio`).

### Next.js: Zmienne NEXT_PUBLIC_* nie działają

Zmienne `NEXT_PUBLIC_*` są wkompilowywane w JavaScript **w czasie budowania** obrazu Docker. Zmiana `.env` na EC2 **nie** aktualizuje bundla — uruchom ponownie **build** obrazu **klienta** w GitLab CI, potem na serwerze `docker compose pull` i `up -d` (albo ręczny job **deploy** z fazy 4).

---

## Porady dotyczące zarządzania kosztami

### AWS Cost Explorer

```bash
# Linux (GNU date) — ostatnie 30 dni
aws ce get-cost-and-usage \
  --time-period Start=$(date -d '-30 days' +%Y-%m-%d),End=$(date +%Y-%m-%d) \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --group-by Type=DIMENSION,Key=SERVICE
```

Na macOS / bez GNU `date` podaj daty ręcznie, np. `Start=2025-01-01,End=2025-01-31`. Gdy API zwróci błąd regionu, dodaj `--region us-east-1`.

W konsoli AWS: **Billing → Cost Explorer** — wizualizacja kosztów z podziałem na usługi.

### Alerty budżetowe

Już skonfigurowane w fazie 2 i 3. Upewnij się, że:
- Budżet AWS jest ustawiony na $1/mies.
- CloudWatch alarm kosztów jest aktywny
- Email jest potwierdzony w subskrypcji SNS

### Zatrzymywanie nieużywanych zasobów

```bash
# Zatrzymaj instancję EC2 (gdy nie potrzebujesz serwera, np. na noc)
aws ec2 stop-instances --instance-ids i-XXXXXXXXX

# Uruchom ponownie
aws ec2 start-instances --instance-ids i-XXXXXXXXX

# UWAGA: Elastic IP nalicza opłaty gdy instancja jest zatrzymana!
# Jeśli zatrzymujesz na dłużej, zwolnij Elastic IP:
aws ec2 release-address --allocation-id eipalloc-XXXXXXXXX
```

### Harmonogram stop/start EC2

Automatyczne zatrzymywanie instancji w nocy (np. 22:00–8:00) aby oszczędzić godziny darmowego tieru:

```bash
# Utwórz regułę EventBridge do zatrzymywania o 22:00 UTC
aws events put-rule \
  --name "ec2-stop-night" \
  --schedule-expression "cron(0 22 * * ? *)"

# Utwórz regułę do uruchamiania o 8:00 UTC
aws events put-rule \
  --name "ec2-start-morning" \
  --schedule-expression "cron(0 8 * * ? *)"
```

Potrzebujesz funkcji Lambda jako targetów tych reguł:

```javascript
import { EC2Client, StopInstancesCommand, StartInstancesCommand } from '@aws-sdk/client-ec2';

const ec2 = new EC2Client({ region: 'eu-central-1' });
const INSTANCE_ID = process.env.EC2_INSTANCE_ID;

export const stopHandler = async () => {
  await ec2.send(new StopInstancesCommand({ InstanceIds: [INSTANCE_ID] }));
  console.log(`Instancja ${INSTANCE_ID} zatrzymana`);
};

export const startHandler = async () => {
  await ec2.send(new StartInstancesCommand({ InstanceIds: [INSTANCE_ID] }));
  console.log(`Instancja ${INSTANCE_ID} uruchomiona`);
};
```

### Ogólne zasady

1. **Monitoruj koszty codziennie** przez pierwsze 2 tygodnie
2. **Panel Free Tier** w konsoli Billing — śledź zużycie w ramach darmowych limitów
3. **Jedna instancja EC2 t2.micro** — nie uruchamiaj drugiej (750 h ÷ 730 h/mies. = ledwo 1 instancja)
4. **Jedna instancja RDS db.t3.micro** — ta sama zasada
5. **Elastic IP** — zawsze przypisany do działającej instancji, inaczej płacisz
6. **S3** — usuń zbędne pliki, włącz lifecycle policy dla starych obiektów
7. **CloudWatch Logs** — ustaw retencję na 7 dni zamiast domyślnego „nigdy nie usuwaj"
8. **Usuwaj nieużywane zasoby** — snapshoty RDS, puste buckety S3, testowe zasoby (patrz angielski *Cost Management Tips*, przykłady `aws rds delete-db-snapshot`, `aws s3 rm`)
9. **Ustaw tagi** na wszystkich zasobach (`Project=assetfolio`) — łatwiej śledzić koszty
10. **Po 12 miesiącach** kończy się większość free tier dla EC2/RDS/S3/CloudFront — zaplanuj koszt ~25 USD/mies. lub migrację (Hetzner, DigitalOcean, Railway itd.)

```bash
# Ustaw retencję logów CloudWatch
aws logs put-retention-policy \
  --log-group-name /aws/lambda/assetfolio-price-refresher \
  --retention-in-days 7
```

---

> **Powodzenia z wdrożeniem!** Wykonuj fazy po kolei — każda buduje na poprzedniej. W razie problemów sprawdź sekcję rozwiązywania problemów lub logi danej usługi.
