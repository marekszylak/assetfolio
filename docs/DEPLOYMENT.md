# Assetfolio — Deployment Guide

Complete step-by-step guide for deploying Assetfolio from a local Docker setup to AWS production with CI/CD, monitoring, and advanced cloud services.

**Linear path to a running server:** Phases **1 → 2 → 3 (RDS) → 4 (GitLab: first pipeline with image builds) → 5 (EC2: `pull` / `up`) → 6 (domain + Cloudflare)**. **Phase 7** adds CloudWatch monitoring. **Phases 8–15** are optional add-ons (S3, Lambda, Kubernetes, etc.).

---

## Table of Contents

- [Cost Overview](#cost-overview)
- [Prerequisites](#prerequisites)
- [Phase 1: Docker (Containerization)](#phase-1-docker-containerization)
- [Phase 2: AWS Foundation (IAM + VPC + Budget)](#phase-2-aws-foundation-iam--vpc--budget)
- [Phase 3: RDS PostgreSQL](#phase-3-rds-postgresql)
- [Phase 4: GitLab CI/CD](#phase-4-gitlab-cicd)
- [Phase 5: EC2 (Application Server)](#phase-5-ec2-application-server)
- [Phase 6: Domain + Cloudflare](#phase-6-domain--cloudflare)
- [Phase 7: CloudWatch (Monitoring)](#phase-7-cloudwatch-monitoring)
- [Phase 8: S3 (File Storage)](#phase-8-s3-file-storage)
- [Phase 9: CloudFront (S3 Asset CDN)](#phase-9-cloudfront-s3-asset-cdn)
- [Phase 10: DynamoDB](#phase-10-dynamodb)
- [Phase 11: Lambda](#phase-11-lambda)
- [Phase 12: SNS + SQS (Event-Driven Architecture)](#phase-12-sns--sqs-event-driven-architecture)
- [Phase 13: GraphQL](#phase-13-graphql)
- [Phase 14: Redis (Advanced Patterns)](#phase-14-redis-advanced-patterns)
- [Phase 15: Kubernetes](#phase-15-kubernetes)
- [Troubleshooting](#troubleshooting)
- [Cost Management Tips](#cost-management-tips)

---

## Cost Overview

All services used in this guide fit within the **AWS Free Tier** (12 months from account creation).

| Service        | Free Tier Limit                        | Our Usage              | Monthly Cost |
| -------------- | -------------------------------------- | ---------------------- | ------------ |
| EC2            | 750 h/mo t2.micro                      | 1 instance, 24/7       | $0           |
| RDS PostgreSQL | 750 h/mo db.t3.micro, 20 GB           | 1 instance, 20 GB      | $0           |
| S3             | 5 GB storage, 20K GET, 2K PUT          | Asset uploads          | $0           |
| CloudFront     | 1 TB transfer, 10M requests            | S3 asset delivery      | $0           |
| DynamoDB       | 25 GB, 25 WCU, 25 RCU                  | Audit logs             | $0           |
| Lambda         | 1M requests, 400K GB-sec               | Cron jobs, processors  | $0           |
| SNS            | 1M publishes                           | Event fan-out          | $0           |
| SQS            | 1M requests                            | Event queues           | $0           |
| CloudWatch     | 10 alarms, 5 GB logs, 3 dashboards    | Monitoring             | $0           |
| Cognito        | 50K MAU (already set up)               | Auth                   | $0           |
| Elastic IP     | 1 free (when attached to running EC2)  | 1 IP                   | $0           |
| Cloudflare     | Free plan: DNS, CDN, SSL, DDoS         | DNS + proxy + SSL      | $0           |
| **Domain**     | —                                      | Porkbun / Cloudflare   | ~$1/mo       |
| **Total**      |                                        |                        | **$0–$2/mo** |

> **Warning**: The free tier lasts 12 months from account creation. After that EC2 and RDS alone cost ~$15–25/mo. Set budget alerts (Phase 2) to avoid surprises.

---

## Prerequisites

Before starting, install the following on your development machine:

```bash
# Docker Desktop (includes Docker Compose)
# https://docs.docker.com/get-docker/

# AWS CLI v2
# https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
aws --version   # should show aws-cli/2.x.x

# kubectl (for Phase 15)
# https://kubernetes.io/docs/tasks/tools/
kubectl version --client

# Node.js 22+ and pnpm 9
node -v   # v22.x
pnpm -v   # 9.x
```

You also need:

- **AWS Account** — sign up at https://aws.amazon.com (credit card required, won't be charged within free tier)
- **Cloudflare Account** — free at https://dash.cloudflare.com/sign-up
- **GitLab Account** — free at https://gitlab.com (for CI/CD)
- **Domain Name** — ~$8–12/year from Porkbun, Namecheap, or Cloudflare Registrar

---

## Phase 1: Docker (Containerization)

This phase explains the existing Docker setup and how to test the production build locally.

### 1.1 Project Dockerfiles

The project has two Dockerfiles, both using multi-stage builds to keep images small.

**API Dockerfile** (`apps/api/Dockerfile`):

```dockerfile
FROM node:22-alpine AS base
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

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /prod/api/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/prisma ./prisma
COPY --from=builder /prod/api/package.json ./

EXPOSE 4000
CMD ["node", "dist/src/main.js"]
```

Key points:
- **Stage 1 (builder)**: installs all deps, generates the Prisma client, compiles TypeScript, then uses `pnpm deploy --prod` to extract only production dependencies into `/prod/api`.
- **Stage 2 (runner)**: copies only the compiled output and production `node_modules` — no source code, no dev dependencies.
- The dummy `DATABASE_URL` is needed because Prisma requires it at generate-time, but it's not actually used for a real connection during the build.

**Client Dockerfile** (`apps/client/Dockerfile`):

```dockerfile
FROM node:22-alpine AS base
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

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/client/.next/standalone ./
COPY --from=builder /app/apps/client/.next/static ./apps/client/.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/client/server.js"]
```

Key points:
- Uses `ARG` for build-time environment variables. Next.js bakes `NEXT_PUBLIC_*` values into the client bundle at build time, so they **must** be provided as build args.
- Relies on `output: 'standalone'` in `next.config.ts`, which produces a self-contained `server.js` with all dependencies bundled — no `node_modules` needed in the runner stage.
- Runs as a non-root `nextjs` user for security.

### 1.2 .dockerignore

The `.dockerignore` prevents sending unnecessary files to the Docker daemon:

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
```

The `**/` prefix patterns match recursively — `**/node_modules` catches both the root and nested `node_modules` directories.

### 1.3 docker-compose.prod.yml

The production compose file runs all services together:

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
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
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

The `migrate` service uses the `profiles: [migrate]` feature — it doesn't start with `docker compose up`. You run it on-demand to apply Prisma migrations.

### 1.4 Next.js `output: 'standalone'`

The client Dockerfile expects `apps/client/next.config.ts` to include `output: 'standalone'` so Next.js emits a self-contained `server.js` under `.next/standalone`:

```typescript
const nextConfig: NextConfig = {
  output: 'standalone',
  // ...
};
```

Without this, the client image build will not produce the paths the Dockerfile copies (`apps/client/server.js` from the standalone output).

### 1.5 Building Images

Both Dockerfiles expect the build context to be the **monorepo root** (not the app directory), because they need `pnpm-lock.yaml`, `pnpm-workspace.yaml`, and shared packages.

```bash
# Build the API image
docker build -f apps/api/Dockerfile -t assetfolio-api .

# Build the client image (provide Cognito build args)
docker build -f apps/client/Dockerfile \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 \
  --build-arg NEXT_PUBLIC_APP_URL=http://localhost:3000 \
  --build-arg AWS_COGNITO_REGION=eu-central-1 \
  --build-arg AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXXX \
  --build-arg AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx \
  --build-arg AWS_COGNITO_DOMAIN=your-domain.auth.eu-central-1.amazoncognito.com \
  -t assetfolio-client .
```

### 1.6 Testing Locally with Production Compose

Create `.env.production` in the repo root:

```bash
POSTGRES_USER=assetfolio
POSTGRES_PASSWORD=strongpassword123
POSTGRES_DB=assetfolio

CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000

AWS_COGNITO_REGION=eu-central-1
AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXXX
AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
AWS_COGNITO_DOMAIN=your-domain.auth.eu-central-1.amazoncognito.com

FINNHUB_API_KEY=your_key
COINGECKO_API_KEY=your_key
GOLDAPI_KEY=your_key
```

Run the stack:

```bash
# Build and start all services
docker compose -f docker-compose.prod.yml --env-file .env.production up --build -d

# Check logs
docker compose -f docker-compose.prod.yml logs -f

# Run database migrations
docker compose -f docker-compose.prod.yml --env-file .env.production --profile migrate run --rm migrate

# Container status
docker compose -f docker-compose.prod.yml ps
```

Visit http://localhost:3000 (client), http://localhost:4000 (API health), and http://localhost:4000/api/docs (Swagger).

### 1.7 Stopping and Cleaning Up

```bash
docker compose -f docker-compose.prod.yml down
# Add -v to also delete database volumes (destructive):
docker compose -f docker-compose.prod.yml down -v
```

---

## Phase 2: AWS Foundation (IAM + VPC + Budget)

### 2.1 Creating an AWS Account

1. Go to https://aws.amazon.com and click "Create an AWS Account".
2. Provide email, password, account name.
3. Enter payment info (you won't be charged within free tier).
4. Choose the **Basic (Free)** support plan.
5. After creation, set the **default region** to `eu-central-1` (Frankfurt) in the console top-right dropdown.

### 2.2 Enabling Billing Alerts and Cost Anomaly Detection

In the AWS Console → **Billing → Billing preferences**, enable:

- **Receive Free Tier Usage Alerts**
- **Receive Billing Alerts** (required for CloudWatch `EstimatedCharges` later)

Optionally create a **Cost Anomaly Detection** monitor (same information as the Polish guide):

```bash
# Cost Management / Cost Explorer API is associated with us-east-1.
# If this fails in another region, add: --region us-east-1
aws ce create-anomaly-monitor \
  --anomaly-monitor '{
    "MonitorName": "assetfolio-cost-monitor",
    "MonitorType": "DIMENSIONAL",
    "MonitorDimension": "SERVICE"
  }' \
  --region eu-central-1
```

### 2.3 AWS Budgets — $0 Surprise Protection

Set a budget alarm **before doing anything else**:

```bash
aws budgets create-budget \
  --account-id $(aws sts get-caller-identity --query Account --output text) \
  --budget '{
    "BudgetName": "assetfolio-zero-spend",
    "BudgetLimit": { "Amount": "1", "Unit": "USD" },
    "TimeUnit": "MONTHLY",
    "BudgetType": "COST"
  }' \
  --notifications-with-subscribers '[{
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [{
      "SubscriptionType": "EMAIL",
      "Address": "your-email@example.com"
    }]
  }]'
```

This emails you when spending exceeds $0.80/month. You can also create it via Console: **Billing → Budgets → Create budget → Cost budget**.

### 2.4 IAM — Users and Policies

**Never use the root account** for daily work. Create an admin user and a CI/CD user.

#### Create admin-user (for you)

```bash
# Create user and an admins group (same pattern as the Polish guide)
aws iam create-user --user-name admin-user
aws iam create-group --group-name Admins
aws iam attach-group-policy \
  --group-name Admins \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess
aws iam add-user-to-group --user-name admin-user --group-name Admins

# Create access keys (save these!)
aws iam create-access-key --user-name admin-user
```

Then configure the CLI:

```bash
aws configure --profile admin
# AWS Access Key ID: <from above>
# AWS Secret Access Key: <from above>
# Default region name: eu-central-1
# Default output format: json
```

**Enable MFA** on the admin-user via Console: IAM → Users → admin-user → Security credentials → Assign MFA device.

#### Create ci-deploy user (for GitLab CI/CD)

```bash
aws iam create-user --user-name ci-deploy
```

Create a custom policy (`ci-deploy-policy.json`):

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
        "ec2:DescribeSecurityGroups"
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
  --policy-arn arn:aws:iam::<ACCOUNT_ID>:policy/ci-deploy-policy

aws iam create-access-key --user-name ci-deploy
```

### 2.5 VPC — Network Foundation

Create a VPC with public and private subnets. The EC2 instance will be in a public subnet; RDS in a private one.

```bash
# Create VPC
VPC_ID=$(aws ec2 create-vpc \
  --cidr-block 10.0.0.0/16 \
  --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=assetfolio-vpc}]' \
  --query 'Vpc.VpcId' --output text)

# Enable DNS hostnames (required for RDS)
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-hostnames '{"Value": true}'

# Create Internet Gateway
IGW_ID=$(aws ec2 create-internet-gateway \
  --tag-specifications 'ResourceType=internet-gateway,Tags=[{Key=Name,Value=assetfolio-igw}]' \
  --query 'InternetGateway.InternetGatewayId' --output text)

aws ec2 attach-internet-gateway --vpc-id $VPC_ID --internet-gateway-id $IGW_ID

# Public subnet (for EC2) — AZ a
PUB_SUB_A=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.1.0/24 \
  --availability-zone eu-central-1a \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-public-a}]' \
  --query 'Subnet.SubnetId' --output text)

# Public subnet (for multi-AZ requirement) — AZ b
PUB_SUB_B=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.2.0/24 \
  --availability-zone eu-central-1b \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-public-b}]' \
  --query 'Subnet.SubnetId' --output text)

# Private subnet (for RDS) — AZ a
PRIV_SUB_A=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.10.0/24 \
  --availability-zone eu-central-1a \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-private-a}]' \
  --query 'Subnet.SubnetId' --output text)

# Private subnet (for RDS multi-AZ group) — AZ b
PRIV_SUB_B=$(aws ec2 create-subnet \
  --vpc-id $VPC_ID \
  --cidr-block 10.0.11.0/24 \
  --availability-zone eu-central-1b \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=assetfolio-private-b}]' \
  --query 'Subnet.SubnetId' --output text)

# Route table for public subnets → Internet Gateway
RTB_ID=$(aws ec2 create-route-table \
  --vpc-id $VPC_ID \
  --tag-specifications 'ResourceType=route-table,Tags=[{Key=Name,Value=assetfolio-public-rt}]' \
  --query 'RouteTable.RouteTableId' --output text)

aws ec2 create-route --route-table-id $RTB_ID --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW_ID
aws ec2 associate-route-table --route-table-id $RTB_ID --subnet-id $PUB_SUB_A
aws ec2 associate-route-table --route-table-id $RTB_ID --subnet-id $PUB_SUB_B

# Enable auto-assign public IP for public subnets
aws ec2 modify-subnet-attribute --subnet-id $PUB_SUB_A --map-public-ip-on-launch
aws ec2 modify-subnet-attribute --subnet-id $PUB_SUB_B --map-public-ip-on-launch
```

### 2.6 Security Groups

```bash
# sg-web: allows HTTP/HTTPS from anywhere (for Cloudflare proxy)
SG_WEB=$(aws ec2 create-security-group \
  --group-name sg-web \
  --description "HTTP/HTTPS from anywhere" \
  --vpc-id $VPC_ID \
  --query 'GroupId' --output text)

aws ec2 authorize-security-group-ingress --group-id $SG_WEB --protocol tcp --port 80 --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id $SG_WEB --protocol tcp --port 443 --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id $SG_WEB --protocol tcp --port 22 --cidr 0.0.0.0/0

# sg-db: allows PostgreSQL from sg-web only
SG_DB=$(aws ec2 create-security-group \
  --group-name sg-db \
  --description "PostgreSQL from app server" \
  --vpc-id $VPC_ID \
  --query 'GroupId' --output text)

aws ec2 authorize-security-group-ingress --group-id $SG_DB --protocol tcp --port 5432 --source-group $SG_WEB
```

> **Note**: In production you should restrict SSH access to your IP (`--cidr YOUR_IP/32`) instead of `0.0.0.0/0`. For this guide, we keep it open for simplicity.

---

## Phase 3: RDS PostgreSQL

### 3.1 Create DB Subnet Group

RDS needs subnets in at least two AZs:

```bash
aws rds create-db-subnet-group \
  --db-subnet-group-name assetfolio-db-subnets \
  --db-subnet-group-description "Private subnets for RDS" \
  --subnet-ids $PRIV_SUB_A $PRIV_SUB_B
```

### 3.2 Launch the RDS Instance

```bash
aws rds create-db-instance \
  --db-instance-identifier assetfolio-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 16.11 \
  --master-username assetfolio_admin \
  --master-user-password 'YourStrongPassword123!' \
  --allocated-storage 20 \
  --storage-type gp2 \
  --db-name assetfolio \
  --vpc-security-group-ids $SG_DB \
  --db-subnet-group-name assetfolio-db-subnets \
  --no-multi-az \
  --no-publicly-accessible \
  --backup-retention-period 7 \
  --storage-encrypted \
  --tags Key=Project,Value=assetfolio
```

Key flags explained:
- `db.t3.micro` — free tier eligible (750 hours/month for 12 months)
- `--allocated-storage 20` — 20 GB, max free tier
- `--no-multi-az` — single AZ (Multi-AZ doubles the cost)
- `--no-publicly-accessible` — only reachable from within the VPC
- `--storage-encrypted` — encryption at rest at no extra cost

Wait for the instance to become available (~5–10 minutes):

```bash
aws rds wait db-instance-available --db-instance-identifier assetfolio-db

# Get the endpoint
RDS_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier assetfolio-db \
  --query 'DBInstances[0].Endpoint.Address' --output text)

echo "RDS Endpoint: $RDS_ENDPOINT"
```

### 3.3 Connection String

The `DATABASE_URL` for Prisma:

```
postgresql://assetfolio_admin:YourStrongPassword123!@<RDS_ENDPOINT>:5432/assetfolio?schema=public
```

### 3.4 Running Prisma Migrations Against RDS

From EC2 (Phase 5), or temporarily allow your IP in the security group:

```bash
DATABASE_URL="postgresql://assetfolio_admin:YourStrongPassword123!@<RDS_ENDPOINT>:5432/assetfolio?schema=public" \
  npx prisma migrate deploy
```

Or if using the Docker migrate service, update `DATABASE_URL` in `.env.production` to point to RDS (using its private DNS name if on the same VPC).

---

## Phase 4: GitLab CI/CD

> **Ordering with EC2:** Add `EC2_HOST` (Elastic IP from Phase 5) **after** the instance exists. You can still push the repo, add `.gitlab-ci.yml`, and run **build** jobs on `master` first — images land in the Container Registry **without** a live server. The manual **deploy** job only makes sense once Phase 5 is done and `.env.production` on EC2 includes `ASSETFOLIO_*`.

### 4.1 Push Repository to GitLab

1. Create a new project on https://gitlab.com (blank project, no README).
2. Push your code:

```bash
git remote add gitlab https://gitlab.com/your-username/assetfolio.git
git push gitlab master
```

### 4.2 GitLab CI Variables

Go to **Settings → CI/CD → Variables** and add:

| Key                          | Value                        | Protected | Masked |
| ---------------------------- | ---------------------------- | --------- | ------ |
| `EC2_SSH_KEY`                | Contents of `assetfolio-key.pem` | Yes   | No     |
| `EC2_HOST`                   | Your Elastic IP              | Yes       | No     |
| `EC2_USER`                   | `ubuntu`                     | Yes       | No     |
| `NEXT_PUBLIC_API_URL`        | `https://api.assetfolio.dev` | No        | No     |
| `NEXT_PUBLIC_APP_URL`        | `https://assetfolio.dev`     | No        | No     |
| `AWS_COGNITO_REGION`         | `eu-central-1`               | No        | No     |
| `AWS_COGNITO_USER_POOL_ID`   | Your pool ID                 | Yes       | Yes    |
| `AWS_COGNITO_CLIENT_ID`      | Your client ID               | Yes       | Yes    |
| `AWS_COGNITO_DOMAIN`         | Your Cognito domain          | Yes       | No     |
| `POSTGRES_USER`              | `assetfolio_admin`           | Yes       | No     |
| `POSTGRES_PASSWORD`          | Your RDS password            | Yes       | Yes    |
| `POSTGRES_DB`                | `assetfolio`                 | Yes       | No     |
| `RDS_ENDPOINT`               | RDS endpoint hostname        | Yes       | No     |
| `FINNHUB_API_KEY`            | Your key                     | Yes       | Yes    |
| `COINGECKO_API_KEY`          | Your key                     | Yes       | Yes    |
| `GOLDAPI_KEY`                | Your key                     | Yes       | Yes    |

On EC2, `ASSETFOLIO_API_IMAGE` and `ASSETFOLIO_CLIENT_IMAGE` in `.env.production` must target the **same** GitLab project registry as `CI_REGISTRY_IMAGE` in the pipeline (e.g. `registry.gitlab.com/your-username/assetfolio/api:latest`).

### 4.3 .gitlab-ci.yml

Create `.gitlab-ci.yml` in the repository root:

```yaml
stages:
  - test
  - build
  - deploy

variables:
  DOCKER_TLS_CERTDIR: "/certs"

# --------------- TEST ---------------
test:api:
  stage: test
  image: node:22-alpine
  before_script:
    - corepack enable && corepack prepare pnpm@9.0.0 --activate
    - pnpm install --frozen-lockfile
  script:
    - pnpm --filter api run lint
    - pnpm --filter api run test
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == "master"

test:client:
  stage: test
  image: node:22-alpine
  before_script:
    - corepack enable && corepack prepare pnpm@9.0.0 --activate
    - pnpm install --frozen-lockfile
  script:
    - pnpm --filter client run lint
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == "master"

# --------------- BUILD ---------------
build:api:
  stage: build
  image: docker:27
  services:
    - docker:27-dind
  before_script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
  script:
    - docker build -f apps/api/Dockerfile -t $CI_REGISTRY_IMAGE/api:$CI_COMMIT_SHA -t $CI_REGISTRY_IMAGE/api:latest .
    - docker push $CI_REGISTRY_IMAGE/api:$CI_COMMIT_SHA
    - docker push $CI_REGISTRY_IMAGE/api:latest
  rules:
    - if: $CI_COMMIT_BRANCH == "master"

build:client:
  stage: build
  image: docker:27
  services:
    - docker:27-dind
  before_script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
  script:
    - >
      docker build -f apps/client/Dockerfile
      --build-arg NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
      --build-arg NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
      --build-arg AWS_COGNITO_REGION=$AWS_COGNITO_REGION
      --build-arg AWS_COGNITO_USER_POOL_ID=$AWS_COGNITO_USER_POOL_ID
      --build-arg AWS_COGNITO_CLIENT_ID=$AWS_COGNITO_CLIENT_ID
      --build-arg AWS_COGNITO_DOMAIN=$AWS_COGNITO_DOMAIN
      -t $CI_REGISTRY_IMAGE/client:$CI_COMMIT_SHA
      -t $CI_REGISTRY_IMAGE/client:latest .
    - docker push $CI_REGISTRY_IMAGE/client:$CI_COMMIT_SHA
    - docker push $CI_REGISTRY_IMAGE/client:latest
  rules:
    - if: $CI_COMMIT_BRANCH == "master"

# --------------- DEPLOY ---------------
deploy:production:
  stage: deploy
  image: alpine:latest
  before_script:
    - apk add --no-cache openssh-client bash
    - eval $(ssh-agent -s)
    - echo "$EC2_SSH_KEY" | tr -d '\r' | ssh-add -
    - mkdir -p ~/.ssh
    - ssh-keyscan -H $EC2_HOST >> ~/.ssh/known_hosts
  script:
    # Unquoted EOF so CI variables expand on the runner before ssh receives the script
    - |
      ssh -o StrictHostKeyChecking=no "$EC2_USER@$EC2_HOST" bash -s << EOF
      set -e
      cd ~/assetfolio
      git pull origin master
      docker login -u gitlab-ci-token -p "$CI_REGISTRY_PASSWORD" "$CI_REGISTRY"
      docker compose -f docker-compose.ec2.yml --env-file .env.production pull api client
      docker compose -f docker-compose.ec2.yml --env-file .env.production up -d
      docker image prune -f
      EOF
  rules:
    - if: $CI_COMMIT_BRANCH == "master"
      when: manual
  environment:
    name: production
    url: https://assetfolio.dev
```

Key points:
- **Test stage** runs on every merge request and push to `master`.
- **Build stage** builds Docker images and pushes them to **GitLab Container Registry** (free, unlimited storage).
- **Deploy stage** is **manual** (`when: manual`) — you click a button in the GitLab UI to deploy. This prevents accidental deploys.
- GitLab free tier provides **400 CI/CD minutes/month** — more than enough for a project of this size.

### 4.4 How the Pipeline Works

**Branch:** This project’s CI targets **`master`** for **build** and **deploy** (tests also run on merge requests). Use **Run pipeline → `master`** if you do not use a `main` branch.

1. **Test** — runs on every merge request and push to `master` (lint + tests).
2. **Build** — builds Docker images and pushes them to GitLab Container Registry.
3. **Deploy** — manual job: SSH to EC2, `git pull`, `docker login` to GitLab Registry, **`docker compose pull`** for `api` and `client`, **`up -d`** (no on-server build), `docker image prune`.

In GitLab go to **CI/CD → Pipelines** and press **Play** on the `deploy` job when you are ready to release.

### 4.5 Optional: building images on EC2

You could switch `docker-compose.ec2.yml` back to `build:` blocks — **not recommended** on **t2.micro** due to OOM. Use a larger instance (e.g. **t3.medium**) or swap if you must build on the server.

---

## Phase 5: EC2 (Application Server)

This guide uses **Ubuntu Server 24.04 LTS** (official Canonical AMI). Instance pricing is the same as Amazon Linux; Ubuntu tends to match the largest set of Docker and community tutorials, which keeps copy-paste examples consistent.

### 5.1 Create a Key Pair

```bash
aws ec2 create-key-pair \
  --key-name assetfolio-key \
  --query 'KeyMaterial' --output text > assetfolio-key.pem

chmod 400 assetfolio-key.pem
```

Keep this file safe — it's your only way to SSH into the server.

### 5.2 Launch the Instance

```bash
# Find latest Ubuntu 24.04 AMI
AMI_ID=$(aws ec2 describe-images \
  --owners 099720109477 \
  --filters "Name=name,Values=ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*" \
             "Name=state,Values=available" \
  --query 'sort_by(Images, &CreationDate)[-1].ImageId' --output text)

# Launch t2.micro
INSTANCE_ID=$(aws ec2 run-instances \
  --image-id $AMI_ID \
  --instance-type t2.micro \
  --key-name assetfolio-key \
  --security-group-ids $SG_WEB \
  --subnet-id $PUB_SUB_A \
  --block-device-mappings '[{"DeviceName":"/dev/sda1","Ebs":{"VolumeSize":20,"VolumeType":"gp3"}}]' \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=assetfolio-server}]' \
  --query 'Instances[0].InstanceId' --output text)

echo "Instance ID: $INSTANCE_ID"

# Wait for it to be running
aws ec2 wait instance-running --instance-ids $INSTANCE_ID
```

### 5.3 Allocate an Elastic IP

An Elastic IP gives the instance a permanent public address (free when attached to a running instance):

```bash
ALLOC_ID=$(aws ec2 allocate-address \
  --domain vpc \
  --query 'AllocationId' --output text)

aws ec2 associate-address --instance-id $INSTANCE_ID --allocation-id $ALLOC_ID

# Get the public IP
ELASTIC_IP=$(aws ec2 describe-addresses \
  --allocation-ids $ALLOC_ID \
  --query 'Addresses[0].PublicIp' --output text)

echo "Elastic IP: $ELASTIC_IP"
```

### 5.4 SSH into the Instance

```bash
ssh -i assetfolio-key.pem ubuntu@$ELASTIC_IP
```

### 5.5 Install Docker on EC2

Once logged in via SSH:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sudo sh

# Add your user to the docker group (no sudo needed for docker commands)
sudo usermod -aG docker $USER

# Install Docker Compose plugin
sudo apt install docker-compose-plugin -y

# Log out and back in for group change to take effect
exit
```

SSH back in and verify:

```bash
ssh -i assetfolio-key.pem ubuntu@$ELASTIC_IP
docker --version
docker compose version
```

### 5.6 Clone the Repository and Deploy

```bash
# Clone your repo
git clone https://gitlab.com/your-username/assetfolio.git
cd assetfolio

# Create the production environment file
nano .env.production
```

Paste the following into `.env.production` (replace placeholders):

```bash
POSTGRES_USER=assetfolio_admin
POSTGRES_PASSWORD=YourStrongPassword123!
POSTGRES_DB=assetfolio

CORS_ORIGIN=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com

AWS_COGNITO_REGION=eu-central-1
AWS_COGNITO_USER_POOL_ID=eu-central-1_XXXXXXX
AWS_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
AWS_COGNITO_DOMAIN=your-domain.auth.eu-central-1.amazoncognito.com

FINNHUB_API_KEY=your_key
COINGECKO_API_KEY=your_key
GOLDAPI_KEY=your_key

# Full Prisma URL (same values as POSTGRES_* / RDS)
DATABASE_URL=postgresql://assetfolio_admin:YourStrongPassword123!@assetfolio-db.xxxxxxxxxxxx.eu-central-1.rds.amazonaws.com:5432/assetfolio?schema=public

# Images from GitLab Container Registry (must match your GitLab project path)
ASSETFOLIO_API_IMAGE=registry.gitlab.com/your-username/assetfolio/api:latest
ASSETFOLIO_CLIENT_IMAGE=registry.gitlab.com/your-username/assetfolio/client:latest
```

If you prefer splitting the DB URL, you can keep `RDS_ENDPOINT` and build `DATABASE_URL` in docs elsewhere — `docker-compose.ec2.yml` expects `DATABASE_URL` in the environment file.

### 5.7 Docker Compose on EC2 (registry images)

The repo includes `docker-compose.ec2.yml`: **api** and **client** use `ASSETFOLIO_API_IMAGE` and `ASSETFOLIO_CLIENT_IMAGE` from `.env.production`. **Do not run `docker compose build` on t2.micro** (~1 GB RAM); Docker builds for this stack trigger **OOM** and can kill SSH and system services. Build in **GitLab CI** (Phase 4) and on EC2 run **`pull` + `up`**.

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

### 5.8 Deploy on EC2 (pull + up, no on-server build)

**Order:** Push the repo to GitLab and run a pipeline on `master` so **build** jobs push images to the Container Registry. Without that, `docker pull` will fail.

On EC2, log in to GitLab Registry (use a [Personal Access Token](https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html) with `read_registry`, or a [Deploy Token](https://docs.gitlab.com/ee/user/project/deploy_tokens/) with `read_registry` — not your web UI password):

```bash
docker login registry.gitlab.com
```

Then:

```bash
cd ~/assetfolio
docker compose -f docker-compose.ec2.yml --env-file .env.production pull
docker compose -f docker-compose.ec2.yml --env-file .env.production up -d

docker compose -f docker-compose.ec2.yml --env-file .env.production ps
docker compose -f docker-compose.ec2.yml --env-file .env.production logs -f
```

### 5.9 Run Migrations Against RDS

```bash
cd ~/assetfolio
docker compose -f docker-compose.ec2.yml --env-file .env.production run --rm \
  api sh -c "./node_modules/.bin/prisma migrate deploy"
```

`DATABASE_URL` must be set in `.env.production`. The API image includes `prisma.config.ts` and the `prisma` package so the CLI does not need a separate `npx` download.

Uses the same **api** image from the registry as production (images must be pulled first).

---

## Phase 6: Domain + Cloudflare

### 6.1 Buy a Domain

Cheap registrars (pick one):
- **Cloudflare Registrar** — at-cost pricing (~$8–10/year for `.com`)
- **Porkbun** — $8.56/year for `.com`, free WHOIS privacy
- **Namecheap** — $9.16/year for `.com`, first year often cheaper

For this guide, we'll assume the domain is `assetfolio.dev` (replace with your actual domain).

### 6.2 Add Domain to Cloudflare

1. Log in to https://dash.cloudflare.com.
2. Click **"Add a site"** → enter your domain → select **Free plan**.
3. Cloudflare will scan existing DNS records. Remove any default ones.
4. Cloudflare shows you two **nameservers** (e.g., `aria.ns.cloudflare.com`, `duke.ns.cloudflare.com`).

### 6.3 Change Nameservers at Your Registrar

At your registrar's dashboard, replace the default nameservers with the Cloudflare ones. Propagation can take up to 24 hours (usually 5–30 minutes).

### 6.4 Create DNS Records

In Cloudflare DNS settings, add:

| Type | Name              | Content (Value)   | Proxy  | TTL  |
| ---- | ----------------- | ----------------- | ------ | ---- |
| A    | `@`               | `<ELASTIC_IP>`    | Proxied | Auto |
| A    | `api`             | `<ELASTIC_IP>`    | Proxied | Auto |

**Proxied** means traffic goes through Cloudflare's CDN and DDoS protection. The orange cloud icon should be on.

### 6.5 SSL Configuration

In Cloudflare dashboard → **SSL/TLS**:

1. Set encryption mode to **Full (Strict)**.
2. Go to **Origin Server** → **Create Certificate**.
3. Let Cloudflare generate a private key and CSR.
4. Choose the hostnames: `assetfolio.dev`, `*.assetfolio.dev`.
5. Validity: 15 years.
6. Copy the **Origin Certificate** and **Private Key**.

### 6.6 Install Nginx as Reverse Proxy on EC2

SSH into EC2:

```bash
sudo apt install nginx -y
```

Save the Cloudflare origin certificate and key:

```bash
sudo mkdir -p /etc/ssl/cloudflare
sudo nano /etc/ssl/cloudflare/origin.pem   # paste the Origin Certificate
sudo nano /etc/ssl/cloudflare/origin-key.pem  # paste the Private Key
sudo chmod 600 /etc/ssl/cloudflare/origin-key.pem
```

Create the Nginx configuration:

```bash
sudo nano /etc/nginx/sites-available/assetfolio
```

Paste the following:

```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name assetfolio.dev api.assetfolio.dev;
    return 301 https://$host$request_uri;
}

# Main app — proxy to Next.js client on port 3000
server {
    listen 443 ssl;
    server_name assetfolio.dev;

    ssl_certificate     /etc/ssl/cloudflare/origin.pem;
    ssl_certificate_key /etc/ssl/cloudflare/origin-key.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# API — proxy to NestJS on port 4000
server {
    listen 443 ssl;
    server_name api.assetfolio.dev;

    ssl_certificate     /etc/ssl/cloudflare/origin.pem;
    ssl_certificate_key /etc/ssl/cloudflare/origin-key.pem;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site and restart Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/assetfolio /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t   # test config
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 6.7 Cloudflare Recommended Settings

In the Cloudflare dashboard:

- **SSL/TLS → Edge Certificates**: Enable "Always Use HTTPS"
- **SSL/TLS → Edge Certificates**: Enable "Automatic HTTPS Rewrites"
- **Speed → Optimization**: Enable Auto Minify (JS, CSS, HTML)
- **Caching → Configuration**: Set Browser Cache TTL to "Respect Existing Headers"
- **Security → Settings**: Set Security Level to "Medium"

### 6.8 Update Cognito Callback URLs

In the AWS Console → Cognito → User Pool → App client settings, update:

- **Allowed callback URLs**: `https://assetfolio.dev/login`, `https://assetfolio.dev/`
- **Allowed sign-out URLs**: `https://assetfolio.dev/login`

### 6.9 Rebuild Docker Images with Domain URLs

`NEXT_PUBLIC_*` values are baked in at **client image build time** in GitLab CI. After updating `.env.production` on EC2 and CI variables, run a new pipeline on `master`, then on the server:

```bash
cd ~/assetfolio
docker login registry.gitlab.com   # if needed
docker compose -f docker-compose.ec2.yml --env-file .env.production pull client api
docker compose -f docker-compose.ec2.yml --env-file .env.production up -d
```

Or trigger the manual **deploy** job from Phase 4.

---

## Phase 7: CloudWatch (Monitoring)

You can create the **billing** alarm anytime (even right after Phase 2). **EC2/RDS alarms** and the dashboard are most useful **after** Phases 3–5, when those resources exist. This phase wraps up monitoring for a running stack.

### 7.1 Billing Alarm

CloudWatch **billing** metrics (`AWS/Billing` / `EstimatedCharges`) are stored only in **`us-east-1` (N. Virginia)** and reflect worldwide charges — not in your workload region. Set the CLI region (or `--region`) to `us-east-1` for this section. See [AWS: Create a billing alarm](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/monitor_estimated_charges_with_cloudwatch.html).

First create the SNS topic for billing alerts **in `us-east-1`** (same region as the alarm):

```bash
# Create the SNS topic and subscribe your email
aws sns create-topic --name billing-alerts --region us-east-1
aws sns subscribe \
  --region us-east-1 \
  --topic-arn arn:aws:sns:us-east-1:$(aws sts get-caller-identity --query Account --output text):billing-alerts \
  --protocol email \
  --notification-endpoint your-email@example.com
```

Check your email and **confirm the subscription** — you'll receive an email from AWS with a confirmation link.

```bash
aws cloudwatch put-metric-alarm \
  --region us-east-1 \
  --alarm-name "assetfolio-billing-alarm" \
  --alarm-description "Alert when AWS charges exceed $1" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --period 21600 \
  --threshold 1 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --dimensions Name=Currency,Value=USD \
  --alarm-actions arn:aws:sns:us-east-1:$(aws sts get-caller-identity --query Account --output text):billing-alerts
```

### 7.2 EC2 CPU Alarm

EC2 metrics live in the region where the instance runs (`eu-central-1` here). The alarm and its SNS action **must be in that same region** — use a separate topic from the billing topic in `us-east-1`.

Create this after launching the EC2 instance (Phase 5), replacing the instance ID. Subscribe the same email if you want both billing and ops notifications:

```bash
aws sns create-topic --name assetfolio-ops-alerts --region eu-central-1
aws sns subscribe \
  --region eu-central-1 \
  --topic-arn arn:aws:sns:eu-central-1:$(aws sts get-caller-identity --query Account --output text):assetfolio-ops-alerts \
  --protocol email \
  --notification-endpoint your-email@example.com
```

```bash
aws cloudwatch put-metric-alarm \
  --region eu-central-1 \
  --alarm-name "assetfolio-ec2-cpu-high" \
  --alarm-description "EC2 CPU above 80% for 5 minutes" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --dimensions Name=InstanceId,Value=i-0xxxxxxxxxxxx \
  --alarm-actions arn:aws:sns:eu-central-1:$(aws sts get-caller-identity --query Account --output text):assetfolio-ops-alerts
```

### 7.3 Basic Dashboard

```bash
aws cloudwatch put-dashboard \
  --dashboard-name assetfolio \
  --dashboard-body '{
    "widgets": [
      {
        "type": "metric",
        "x": 0, "y": 0, "width": 12, "height": 6,
        "properties": {
          "metrics": [
            ["AWS/EC2", "CPUUtilization", "InstanceId", "i-0xxxxxxxxxxxx"]
          ],
          "period": 300,
          "stat": "Average",
          "region": "eu-central-1",
          "title": "EC2 CPU Utilization"
        }
      },
      {
        "type": "metric",
        "x": 12, "y": 0, "width": 12, "height": 6,
        "properties": {
          "metrics": [
            ["AWS/RDS", "CPUUtilization", "DBInstanceIdentifier", "assetfolio-db"],
            ["AWS/RDS", "FreeStorageSpace", "DBInstanceIdentifier", "assetfolio-db"]
          ],
          "period": 300,
          "stat": "Average",
          "region": "eu-central-1",
          "title": "RDS Metrics"
        }
      }
    ]
  }'
```

> Replace `i-0xxxxxxxxxxxx` and `assetfolio-db` with your actual resource IDs after creating them in later phases.

---

## Phase 8: S3 (File Storage)

### 8.1 Create S3 Bucket

```bash
aws s3api create-bucket \
  --bucket assetfolio-assets \
  --region eu-central-1 \
  --create-bucket-configuration LocationConstraint=eu-central-1

# Block public access (we'll use presigned URLs or CloudFront)
aws s3api put-public-access-block \
  --bucket assetfolio-assets \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

### 8.2 IAM Policy for API Server

Create `s3-api-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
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

```bash
aws iam create-policy \
  --policy-name assetfolio-s3-access \
  --policy-document file://s3-api-policy.json
```

If using an EC2 instance role (recommended over access keys):

```bash
# Create instance role
aws iam create-role \
  --role-name assetfolio-ec2-role \
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }]
  }'

# Attach S3 policy
aws iam attach-role-policy \
  --role-name assetfolio-ec2-role \
  --policy-arn arn:aws:iam::<ACCOUNT_ID>:policy/assetfolio-s3-access

# Create instance profile and attach role
aws iam create-instance-profile --instance-profile-name assetfolio-ec2-profile
aws iam add-role-to-instance-profile \
  --instance-profile-name assetfolio-ec2-profile \
  --role-name assetfolio-ec2-role

# Associate with EC2 instance
aws ec2 associate-iam-instance-profile \
  --instance-id $INSTANCE_ID \
  --iam-instance-profile Name=assetfolio-ec2-profile
```

### 8.3 NestJS File Upload Service

Install the AWS SDK:

```bash
pnpm --filter api add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

Create `apps/api/src/storage/storage.service.ts`:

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
  private readonly s3: S3Client;
  private readonly bucket = process.env.S3_BUCKET || 'assetfolio-assets';

  constructor() {
    this.s3 = new S3Client({ region: process.env.AWS_REGION || 'eu-central-1' });
  }

  async upload(key: string, body: Buffer, contentType: string): Promise<string> {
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

  async getPresignedUploadUrl(key: string, contentType: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.s3, command, { expiresIn: 300 });
  }

  async getPresignedDownloadUrl(key: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.s3, command, { expiresIn: 3600 });
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }
}
```

### 8.4 Presigned URL Flow (Browser Direct Upload)

The browser uploads directly to S3 — the API just generates a presigned URL:

1. Client requests `POST /api/storage/presign` with `{ fileName, contentType }`.
2. API generates a presigned `PutObject` URL valid for 5 minutes.
3. Client does a `PUT` request directly to the S3 URL with the file body.
4. Client sends the S3 key back to the API to store in the database.

This avoids sending large files through the API server.

### 8.5 S3 Free Tier (12 Months)

For the first 12 months after account creation (typical free tier):

- **5 GB** standard storage
- **20,000** GET and **2,000** PUT/COPY/POST/LIST requests
- **15 GB** data transfer out to the internet per month

After free tier, you pay per GB stored and per request — still cheap at low volume.

---

## Phase 9: CloudFront (S3 Asset CDN)

Since Cloudflare handles the main app CDN, CloudFront is used only for S3 asset delivery (images, documents).

### 9.1 Create Origin Access Control

```bash
OAC_ID=$(aws cloudfront create-origin-access-control \
  --origin-access-control-config '{
    "Name": "assetfolio-s3-oac",
    "OriginAccessControlOriginType": "s3",
    "SigningBehavior": "always",
    "SigningProtocol": "sigv4"
  }' \
  --query 'OriginAccessControl.Id' --output text)
```

### 9.2 Create CloudFront Distribution

```bash
aws cloudfront create-distribution \
  --distribution-config '{
    "CallerReference": "assetfolio-assets-'$(date +%s)'",
    "Comment": "Assetfolio S3 assets CDN",
    "Enabled": true,
    "Origins": {
      "Quantity": 1,
      "Items": [{
        "Id": "S3-assetfolio-assets",
        "DomainName": "assetfolio-assets.s3.eu-central-1.amazonaws.com",
        "OriginAccessControlId": "'$OAC_ID'",
        "S3OriginConfig": { "OriginAccessIdentity": "" }
      }]
    },
    "DefaultCacheBehavior": {
      "TargetOriginId": "S3-assetfolio-assets",
      "ViewerProtocolPolicy": "redirect-to-https",
      "AllowedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"] },
      "CachedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"] },
      "ForwardedValues": { "QueryString": false, "Cookies": { "Forward": "none" } },
      "MinTTL": 0,
      "DefaultTTL": 86400,
      "MaxTTL": 31536000,
      "Compress": true
    },
    "PriceClass": "PriceClass_100",
    "ViewerCertificate": { "CloudFrontDefaultCertificate": true }
  }'
```

### 9.3 Update S3 Bucket Policy for CloudFront

```bash
DIST_ARN=$(aws cloudfront list-distributions \
  --query "DistributionList.Items[?Comment=='Assetfolio S3 assets CDN'].ARN" --output text)

aws s3api put-bucket-policy --bucket assetfolio-assets --policy '{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudFrontServicePrincipal",
    "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::assetfolio-assets/*",
    "Condition": {
      "StringEquals": {
        "AWS:SourceArn": "'$DIST_ARN'"
      }
    }
  }]
}'
```

### 9.4 Usage

After the distribution deploys (~5–10 minutes), access assets via:

```
https://d1234567890ab.cloudfront.net/uploads/avatar.jpg
```

Free tier: **1 TB data transfer out** and **10 million HTTP requests** per month for 12 months.

### 9.5 CloudFront Free Tier Summary

Same 12‑month window as most compute/storage free tier benefits:

- **1 TB** data transfer out per month
- **10 million** HTTP/HTTPS requests per month

Use `PriceClass_100` (North America + Europe) in the distribution config to avoid expensive edge locations while learning.

---

## Phase 10: DynamoDB

### 10.1 Use Case: Audit Log / Activity Tracking

DynamoDB is ideal for high-write, time-series data like activity logs: "User X added asset Y to portfolio Z at time T."

### 10.2 Table Design

| Attribute     | Type   | Role                  |
| ------------- | ------ | --------------------- |
| `userId`      | String | Partition Key (PK)    |
| `sk`          | String | Sort Key — `timestamp#action` |
| `action`      | String | Event type            |
| `resourceType`| String | `portfolio`, `asset`  |
| `resourceId`  | String | UUID of the resource  |
| `metadata`    | Map    | Additional details    |
| `ttl`         | Number | Auto-expire after N days |

### 10.3 Create the Table

```bash
aws dynamodb create-table \
  --table-name assetfolio-activity \
  --attribute-definitions \
    AttributeName=userId,AttributeType=S \
    AttributeName=sk,AttributeType=S \
    AttributeName=action,AttributeType=S \
  --key-schema \
    AttributeName=userId,KeyType=HASH \
    AttributeName=sk,KeyType=RANGE \
  --global-secondary-indexes '[{
    "IndexName": "ActivityByType",
    "KeySchema": [
      { "AttributeName": "action", "KeyType": "HASH" },
      { "AttributeName": "sk", "KeyType": "RANGE" }
    ],
    "Projection": { "ProjectionType": "ALL" },
    "ProvisionedThroughput": { "ReadCapacityUnits": 5, "WriteCapacityUnits": 5 }
  }]' \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
  --tags Key=Project,Value=assetfolio

# Enable TTL for auto-cleanup
aws dynamodb update-time-to-live \
  --table-name assetfolio-activity \
  --time-to-live-specification Enabled=true,AttributeName=ttl
```

### 10.4 NestJS DynamoDB Service

Install the SDK:

```bash
pnpm --filter api add @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
```

Create `apps/api/src/activity/activity.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';

@Injectable()
export class ActivityService {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName = 'assetfolio-activity';

  constructor() {
    const client = new DynamoDBClient({
      region: process.env.AWS_REGION || 'eu-central-1',
      ...(process.env.DYNAMODB_ENDPOINT && {
        endpoint: process.env.DYNAMODB_ENDPOINT,
      }),
    });
    this.docClient = DynamoDBDocumentClient.from(client);
  }

  async log(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const now = new Date().toISOString();
    const ttl = Math.floor(Date.now() / 1000) + 90 * 24 * 60 * 60; // 90 days

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          userId,
          sk: `${now}#${action}`,
          action,
          resourceType,
          resourceId,
          metadata: metadata || {},
          ttl,
          createdAt: now,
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
}
```

### 10.5 Local Development

The existing `docker-compose.yml` already includes `dynamodb-local` on port 8000. Set `DYNAMODB_ENDPOINT=http://localhost:8000` in development. In production, remove the variable and the SDK will use the real AWS DynamoDB endpoint.

Create the table locally:

```bash
aws dynamodb create-table \
  --endpoint-url http://localhost:8000 \
  --table-name assetfolio-activity \
  --attribute-definitions \
    AttributeName=userId,AttributeType=S \
    AttributeName=sk,AttributeType=S \
    AttributeName=action,AttributeType=S \
  --key-schema \
    AttributeName=userId,KeyType=HASH \
    AttributeName=sk,KeyType=RANGE \
  --global-secondary-indexes '[{
    "IndexName": "ActivityByType",
    "KeySchema": [
      { "AttributeName": "action", "KeyType": "HASH" },
      { "AttributeName": "sk", "KeyType": "RANGE" }
    ],
    "Projection": { "ProjectionType": "ALL" },
    "ProvisionedThroughput": { "ReadCapacityUnits": 5, "WriteCapacityUnits": 5 }
  }]' \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```

### 10.6 DynamoDB Free Tier Summary

Always-on free tier allowances (not limited to the first 12 months):

- **25 GB** of storage
- **25 provisioned WCU** and **25 provisioned RCU** (if you use provisioned mode)
- **200 million** DynamoDB Streams read request units per month

On-demand billing has separate free thresholds; see **Billing → Free Tier** in the console for your account.

---

## Phase 11: Lambda

### 11.1 Use Cases

| Function               | Trigger                    | Purpose                            |
| ---------------------- | -------------------------- | ---------------------------------- |
| `pricing-cache-refresh`| EventBridge cron (5 min)   | Warm the Redis pricing cache       |
| `s3-thumbnail`         | S3 PutObject event         | Generate thumbnails for uploads    |
| `sqs-consumer`         | SQS queue message          | Process async events               |

### 11.2 Project Setup with AWS SAM

Install AWS SAM CLI: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

Create `infra/lambda/` directory:

```bash
mkdir -p infra/lambda/pricing-cache-refresh
mkdir -p infra/lambda/s3-thumbnail
```

### 11.3 Pricing Cache Refresh Function

`infra/lambda/pricing-cache-refresh/index.mjs`:

```javascript
import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL;

export const handler = async (event) => {
  const symbols = {
    stocks: ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA'],
    crypto: ['bitcoin', 'ethereum', 'solana'],
  };

  console.log('Refreshing pricing cache for', symbols);

  try {
    const stockResponse = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${symbols.stocks[0]}&token=${process.env.FINNHUB_API_KEY}`
    );
    const stockData = await stockResponse.json();
    console.log('Sample stock data:', stockData);
  } catch (error) {
    console.error('Cache refresh failed:', error);
    throw error;
  }

  return { statusCode: 200, body: 'Cache refreshed' };
};
```

### 11.4 S3 Thumbnail Generator

`infra/lambda/s3-thumbnail/index.mjs`:

```javascript
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({});

export const handler = async (event) => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    if (key.startsWith('thumbnails/')) continue;

    console.log(`Processing: ${bucket}/${key}`);

    const original = await s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: key })
    );

    const thumbKey = `thumbnails/${key}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: thumbKey,
        Body: await original.Body.transformToByteArray(),
        ContentType: original.ContentType,
      })
    );

    console.log(`Thumbnail created: ${thumbKey}`);
  }
};
```

### 11.5 SAM Template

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

### 11.6 Deploy with SAM

```bash
cd infra/lambda

# Build
sam build

# Deploy (first time — guided)
sam deploy --guided
# Stack name: assetfolio-lambda
# Region: eu-central-1
# Confirm changes before deploy: y
# Allow SAM CLI IAM role creation: y
```

Free tier: **1 million requests** and **400,000 GB-seconds** per month — indefinitely.

### 11.7 Alternative: Deploy with AWS CLI + EventBridge (No SAM)

If you prefer not to use SAM, you can package a function as a zip and wire **EventBridge** with the AWS CLI (mirrors the Polish guide). Example for a price refresher:

```bash
mkdir -p lambda/price-refresher && cd lambda/price-refresher
npm init -y
npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
# add index.mjs (handler), then:
zip -r function.zip index.mjs node_modules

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

ROLE_ARN=$(aws iam get-role --role-name assetfolio-lambda-role --query 'Role.Arn' --output text)

aws lambda create-function \
  --function-name assetfolio-price-refresher \
  --runtime nodejs22.x \
  --handler index.handler \
  --role "$ROLE_ARN" \
  --zip-file fileb://function.zip \
  --timeout 60 \
  --memory-size 128 \
  --environment "Variables={FINNHUB_API_KEY=your-key,AWS_REGION=eu-central-1}"

aws events put-rule \
  --name assetfolio-price-refresh-schedule \
  --schedule-expression "rate(5 minutes)"

aws lambda add-permission \
  --function-name assetfolio-price-refresher \
  --statement-id eventbridge-invoke \
  --action lambda:InvokeFunction \
  --principal events.amazonaws.com \
  --source-arn "$(aws events describe-rule --name assetfolio-price-refresh-schedule --query 'Arn' --output text)"

LAMBDA_ARN=$(aws lambda get-function --function-name assetfolio-price-refresher --query 'Configuration.FunctionArn' --output text)
aws events put-targets \
  --rule assetfolio-price-refresh-schedule \
  --targets "Id=1,Arn=$LAMBDA_ARN"
```

Adjust IAM policies to least privilege for production (avoid `AmazonDynamoDBFullAccess` if you only touch one table).

---

## Phase 12: SNS + SQS (Event-Driven Architecture)

### 12.1 Architecture

```
NestJS API  →  SNS Topic (assetfolio-events)
                    ├──→ SQS Queue (activity-log)    → Lambda (log to DynamoDB)
                    ├──→ SQS Queue (notifications)   → Lambda (send email/push)
                    └──→ SQS Queue (analytics)       → Lambda (track metrics)
```

### 12.2 Create SNS Topic

```bash
TOPIC_ARN=$(aws sns create-topic \
  --name assetfolio-events \
  --query 'TopicArn' --output text)

echo "SNS Topic: $TOPIC_ARN"
```

### 12.3 Create SQS Queues with Dead-Letter Queues

```bash
# Dead-letter queue (for failed messages)
DLQ_ARN=$(aws sqs create-queue \
  --queue-name assetfolio-activity-dlq \
  --attributes '{"MessageRetentionPeriod":"1209600"}' \
  --query 'QueueUrl' --output text)

DLQ_ARN_FULL=$(aws sqs get-queue-attributes \
  --queue-url $DLQ_ARN \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' --output text)

# Main queue
QUEUE_URL=$(aws sqs create-queue \
  --queue-name assetfolio-activity-log \
  --attributes '{
    "VisibilityTimeout": "60",
    "MessageRetentionPeriod": "345600",
    "RedrivePolicy": "{\"deadLetterTargetArn\":\"'$DLQ_ARN_FULL'\",\"maxReceiveCount\":\"3\"}"
  }' \
  --query 'QueueUrl' --output text)

QUEUE_ARN=$(aws sqs get-queue-attributes \
  --queue-url $QUEUE_URL \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' --output text)
```

### 12.4 Subscribe SQS to SNS

Allow SNS to send messages to SQS:

```bash
# Set SQS policy
aws sqs set-queue-attributes \
  --queue-url $QUEUE_URL \
  --attributes '{
    "Policy": "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"sns.amazonaws.com\"},\"Action\":\"sqs:SendMessage\",\"Resource\":\"'$QUEUE_ARN'\",\"Condition\":{\"ArnEquals\":{\"aws:SourceArn\":\"'$TOPIC_ARN'\"}}}]}"
  }'

# Subscribe
aws sns subscribe \
  --topic-arn $TOPIC_ARN \
  --protocol sqs \
  --notification-endpoint $QUEUE_ARN
```

### 12.5 Publishing Events from NestJS

Install the SDK:

```bash
pnpm --filter api add @aws-sdk/client-sns
```

Create `apps/api/src/events/events.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

export type EventType =
  | 'PORTFOLIO_CREATED'
  | 'PORTFOLIO_DELETED'
  | 'ASSET_ADDED'
  | 'ASSET_REMOVED'
  | 'USER_REGISTERED';

interface AppEvent {
  type: EventType;
  userId: string;
  resourceId: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

@Injectable()
export class EventsService {
  private readonly sns: SNSClient;
  private readonly topicArn: string;

  constructor() {
    this.sns = new SNSClient({ region: process.env.AWS_REGION || 'eu-central-1' });
    this.topicArn = process.env.SNS_TOPIC_ARN || '';
  }

  async publish(
    type: EventType,
    userId: string,
    resourceId: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    if (!this.topicArn) return;

    const event: AppEvent = {
      type,
      userId,
      resourceId,
      data,
      timestamp: new Date().toISOString(),
    };

    await this.sns.send(
      new PublishCommand({
        TopicArn: this.topicArn,
        Message: JSON.stringify(event),
        MessageAttributes: {
          eventType: { DataType: 'String', StringValue: type },
        },
      }),
    );
  }
}
```

Usage in a controller or service:

```typescript
await this.eventsService.publish('PORTFOLIO_CREATED', userId, portfolio.id, {
  name: portfolio.name,
});
```

### 12.6 SQS Filter Policy

To route only specific events to specific queues, use a **filter policy** on the SNS subscription:

```bash
SUBSCRIPTION_ARN=$(aws sns list-subscriptions-by-topic \
  --topic-arn $TOPIC_ARN \
  --query "Subscriptions[?Endpoint=='$QUEUE_ARN'].SubscriptionArn" --output text)

aws sns set-subscription-attributes \
  --subscription-arn $SUBSCRIPTION_ARN \
  --attribute-name FilterPolicy \
  --attribute-value '{"eventType": ["PORTFOLIO_CREATED", "ASSET_ADDED", "USER_REGISTERED"]}'
```

### 12.7 Lambda as SQS Consumer

Point a function at the queue so messages are processed automatically:

```bash
aws lambda create-event-source-mapping \
  --function-name assetfolio-event-processor \
  --event-source-arn $QUEUE_ARN \
  --batch-size 10
```

Example handler body (payload is the SNS-wrapped message SQS received from the topic subscription):

```javascript
export const handler = async (event) => {
  for (const record of event.Records) {
    const snsMessage = JSON.parse(record.body);
    const payload = JSON.parse(snsMessage.Message);
    console.log(`Event: ${payload.type || payload.eventType}`, payload);
  }
};
```

### 12.8 Free Tier (SNS + SQS)

Free tier: **1 million SNS publishes** and **1 million SQS requests** per month — indefinitely (not limited to the first 12 months).

---

## Phase 13: GraphQL

### 13.1 Adding GraphQL Alongside REST

GraphQL can coexist with the existing REST API. Both run on the same NestJS server.

```bash
pnpm --filter api add @nestjs/graphql @nestjs/apollo @apollo/server graphql
```

### 13.2 Configure the GraphQL Module

In `apps/api/src/app.module.ts`, add:

```typescript
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: process.env.NODE_ENV !== 'production',
      introspection: process.env.NODE_ENV !== 'production',
    }),
    // ... existing modules
  ],
})
export class AppModule {}
```

### 13.3 Example Resolver (Code-First)

Create `apps/api/src/portfolios/portfolios.resolver.ts`:

```typescript
import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { PortfoliosService } from './portfolios.service';

@ObjectType()
class PortfolioType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  userId: string;

  @Field()
  createdAt: Date;
}

@Resolver(() => PortfolioType)
export class PortfoliosResolver {
  constructor(private readonly portfoliosService: PortfoliosService) {}

  @Query(() => [PortfolioType], { name: 'portfolios' })
  async getPortfolios(@Args('userId') userId: string) {
    return this.portfoliosService.findAllByUser(userId);
  }

  @Query(() => PortfolioType, { name: 'portfolio', nullable: true })
  async getPortfolio(@Args('id') id: string) {
    return this.portfoliosService.findOne(id);
  }

  @Mutation(() => PortfolioType)
  async createPortfolio(
    @Args('name') name: string,
    @Args('userId') userId: string,
  ) {
    return this.portfoliosService.create({ name, userId });
  }
}
```

### 13.4 Testing GraphQL

Start the API and visit `http://localhost:4000/graphql` for the playground:

```graphql
query {
  portfolios(userId: "user-uuid-here") {
    id
    name
    createdAt
  }
}

mutation {
  createPortfolio(name: "Tech Stocks", userId: "user-uuid-here") {
    id
    name
  }
}
```

### 13.5 Client-Side GraphQL

For the Next.js client, you can use **Apollo Client** alongside RTK Query:

```bash
pnpm --filter client add @apollo/client graphql
```

```typescript
import { ApolloClient, InMemoryCache, gql } from '@apollo/client';

const apolloClient = new ApolloClient({
  uri: `${process.env.NEXT_PUBLIC_API_URL}/graphql`,
  cache: new InMemoryCache(),
});

const GET_PORTFOLIOS = gql`
  query GetPortfolios($userId: String!) {
    portfolios(userId: $userId) {
      id
      name
      createdAt
    }
  }
`;
```

Keep the existing RTK Query setup for REST endpoints and use Apollo Client for new GraphQL features.

---

## Phase 14: Redis (Advanced Patterns)

The project already uses Redis for pricing cache with stale-while-revalidate. Here are additional patterns to implement.

### 14.1 Rate Limiting (Sliding Window)

Create `apps/api/src/common/rate-limiter.service.ts`:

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

### 14.2 Pub/Sub for Real-Time Notifications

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
      // Forward to WebSocket clients, SSE, etc.
    });
  }

  async publish(channel: string, data: Record<string, unknown>) {
    await this.publisher.publish(channel, JSON.stringify(data));
  }
}
```

### 14.3 Leaderboard with Sorted Sets

Track portfolio performance rankings:

```typescript
async updatePortfolioScore(portfolioId: string, returnPercent: number) {
  await this.redis.zadd('leaderboard:returns', returnPercent, portfolioId);
}

async getTopPortfolios(limit = 10) {
  return this.redis.zrevrange('leaderboard:returns', 0, limit - 1, 'WITHSCORES');
}
```

### 14.4 Session Store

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

### 14.5 Production Note

On EC2, Redis runs as a Docker container (defined in `docker-compose.ec2.yml`). **Do not use AWS ElastiCache** — it has no free tier and costs ~$13/month for the smallest instance. The Docker container is sufficient for a single-server deployment and persists data with `appendonly yes`.

---

## Phase 15: Kubernetes

### 15.1 Local Learning Setup

Install minikube for local Kubernetes development:

```bash
# macOS
brew install minikube kubectl

# Linux
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Windows (with Chocolatey)
choco install minikube kubernetes-cli

# Start minikube
minikube start --driver=docker --memory=4096 --cpus=2
```

### 15.2 Kubernetes Manifests Structure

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

### 15.3 Namespace

`k8s/namespace.yaml`:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: assetfolio
```

### 15.4 ConfigMap

`k8s/configmap.yaml`:

```yaml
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
  CORS_ORIGIN: "https://assetfolio.dev"
  AWS_COGNITO_REGION: "eu-central-1"
```

### 15.5 Secrets

`k8s/secrets.yaml` (base64 encoded):

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: assetfolio-secrets
  namespace: assetfolio
type: Opaque
data:
  DATABASE_URL: cG9zdGdyZXNxbDovLy4uLg==
  AWS_COGNITO_USER_POOL_ID: ZXUtY2VudHJhbC0xX1hYWA==
  AWS_COGNITO_CLIENT_ID: eHh4eHh4eHg=
  FINNHUB_API_KEY: eW91cl9rZXk=
  COINGECKO_API_KEY: eW91cl9rZXk=
```

Generate base64 values:

```bash
echo -n 'postgresql://...' | base64
```

### 15.6 API Deployment

`k8s/api/deployment.yaml`:

```yaml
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
          image: registry.gitlab.com/your-username/assetfolio/api:latest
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
              path: /api/health
              port: 4000
            initialDelaySeconds: 10
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /api/health
              port: 4000
            initialDelaySeconds: 15
            periodSeconds: 10
```

### 15.7 API Service

`k8s/api/service.yaml`:

```yaml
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
      protocol: TCP
  type: ClusterIP
```

### 15.8 Client Deployment & Service

`k8s/client/deployment.yaml`:

```yaml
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
          image: registry.gitlab.com/your-username/assetfolio/client:latest
          ports:
            - containerPort: 3000
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "256Mi"
              cpu: "300m"
          readinessProbe:
            httpGet:
              path: /
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 5
```

`k8s/client/service.yaml`:

```yaml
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
      protocol: TCP
  type: ClusterIP
```

### 15.9 Redis Deployment

`k8s/redis/deployment.yaml`:

```yaml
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

`k8s/redis/service.yaml`:

```yaml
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

### 15.10 Ingress

Install nginx-ingress-controller:

```bash
# On minikube
minikube addons enable ingress

# On a real cluster
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.12.0/deploy/static/provider/cloud/deploy.yaml
```

`k8s/ingress.yaml`:

```yaml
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
    - host: assetfolio.dev
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: client-service
                port:
                  number: 3000
    - host: api.assetfolio.dev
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

### 15.11 Horizontal Pod Autoscaler

`k8s/hpa.yaml`:

```yaml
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
  minReplicas: 2
  maxReplicas: 5
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

### 15.12 Deploy to Minikube

```bash
# Apply all manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/redis/
kubectl apply -f k8s/api/
kubectl apply -f k8s/client/
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml

# Check status
kubectl get all -n assetfolio

# View logs
kubectl logs -n assetfolio -l app=api --tail=50

# Port-forward for local testing
kubectl port-forward -n assetfolio svc/client-service 3000:3000
kubectl port-forward -n assetfolio svc/api-service 4000:4000
```

### 15.13 Production: k3s on EC2 (Not EKS!)

**Do NOT use EKS** — it costs $72/month for the control plane alone. Instead, use **k3s**, a lightweight Kubernetes distribution that runs on a single EC2 instance.

```bash
# SSH into EC2
ssh -i assetfolio-key.pem ubuntu@$ELASTIC_IP

# Install k3s
curl -sfL https://get.k3s.io | sh -

# Verify
sudo kubectl get nodes

# Copy kubeconfig for local kubectl
sudo cat /etc/rancher/k3s/k3s.yaml
# Copy this to your local machine at ~/.kube/config
# Replace "server: https://127.0.0.1:6443" with "server: https://<ELASTIC_IP>:6443"
```

Then apply the same k8s manifests from your local machine.

### 15.14 Sealed Secrets for Production

Instead of plain `Secret` resources, use **Sealed Secrets** to safely store encrypted secrets in Git:

```bash
# Install kubeseal CLI
brew install kubeseal  # or download from GitHub

# Install the controller in the cluster
kubectl apply -f https://github.com/bitnami-labs/sealed-secrets/releases/latest/download/controller.yaml

# Seal a secret
kubeseal --format yaml < k8s/secrets.yaml > k8s/sealed-secrets.yaml

# The sealed-secrets.yaml is safe to commit to Git
```

---

## Troubleshooting

### Docker: Container Fails to Start

```bash
docker logs assetfolio-api
docker logs assetfolio-client
docker exec -it assetfolio-api sh
docker exec assetfolio-api env | grep DATABASE
```

**Common cause**: `Error: P1001: Can't reach database server` — verify PostgreSQL/RDS is up, `DATABASE_URL` points at the right host (`postgres` in Compose, RDS endpoint on EC2), and security groups allow port **5432** from the app tier.

### Docker Build Failures

**Problem**: `pnpm install --frozen-lockfile` fails.

```
ERR_PNPM_FROZEN_LOCKFILE  Cannot perform modifications to the lockfile
```

**Solution**: Regenerate the lockfile locally and commit it:

```bash
pnpm install
git add pnpm-lock.yaml
git commit -m "update lockfile"
```

**Problem**: Prisma generate fails during API build.

```
Error: ENOENT: no such file or directory, open 'prisma/schema.prisma'
```

**Solution**: Ensure the `COPY . .` step comes before `prisma generate` in the Dockerfile, and that `prisma/` is not in `.dockerignore`.

---

### Database Connection Issues

**Problem**: API can't connect to RDS.

**Check**:

```bash
# From EC2, test connectivity
sudo apt install postgresql-client -y
psql "postgresql://assetfolio_admin:YourPassword@<RDS_ENDPOINT>:5432/assetfolio"
```

**Common causes**:
- Security group `sg-db` doesn't allow inbound from `sg-web` on port 5432.
- RDS is in a private subnet without connectivity to the EC2 subnet.
- Wrong password or username.

**Fix**: Verify security group rules:

```bash
aws ec2 describe-security-groups --group-ids $SG_DB
```

---

### EC2: SSH Connection Fails

```bash
aws ec2 describe-instance-status --instance-ids "$INSTANCE_ID"
aws ec2 describe-security-groups --group-ids "$SG_WEB"
chmod 400 assetfolio-key.pem
```

Ensure the security group allows **TCP 22** from your IP (or temporarily `0.0.0.0/0` only while testing).

---

### Kubernetes: Pod in CrashLoopBackOff

```bash
kubectl logs "<pod-name>" -n assetfolio
kubectl describe pod "<pod-name>" -n assetfolio
kubectl top pods -n assetfolio
```

---

### Cognito Callback URL Mismatch

**Problem**: After login, Cognito redirects to `localhost:3000` instead of the domain.

**Solution**:
1. In AWS Console → Cognito → User Pool → App Client, update callback/sign-out URLs.
2. Rebuild the client Docker image with correct `NEXT_PUBLIC_APP_URL`.
3. Make sure `AWS_COGNITO_DOMAIN` is set (the Cognito hosted UI domain, not your app domain).

---

### Next.js: `NEXT_PUBLIC_*` Not Updating

`NEXT_PUBLIC_*` variables are baked into the client bundle at **image build time**. Changing `.env` on the server alone does nothing — rebuild the **client** image in **GitLab CI**, then on EC2 run `docker compose pull` and `up -d` (or the manual **deploy** job).

---

### Cloudflare SSL Issues

**Problem**: ERR_SSL_VERSION_OR_CIPHER_MISMATCH or infinite redirect loops.

**Check the SSL mode** in Cloudflare:
- **Full (Strict)** requires a valid certificate on the origin server (use Cloudflare Origin Certificate).
- **Flexible** means Cloudflare connects to your origin over HTTP — this causes redirect loops if Nginx forces HTTPS.

**Fix**: Use **Full (Strict)** with a Cloudflare Origin Certificate installed on Nginx (as shown in Phase 6).

---

### Container Running Out of Memory

**Problem**: `docker compose` containers get OOM-killed on t2.micro (1 GB RAM). **`docker compose build`** on EC2 is a common trigger (e.g. `docker-buildx`); prefer **GitLab CI builds + `docker compose pull`** on the server (see Phase 5.7–5.8 and Phase 4).

**Additional mitigations** if you still hit memory pressure at runtime:
- Add memory limits to `docker-compose.ec2.yml`:
  ```yaml
  services:
    api:
      deploy:
        resources:
          limits:
            memory: 300M
    client:
      deploy:
        resources:
          limits:
            memory: 200M
    redis:
      deploy:
        resources:
          limits:
            memory: 128M
  ```
- Enable swap on EC2:
  ```bash
  sudo fallocate -l 1G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
  ```

---

### Prisma Migration Drift

**Problem**: `prisma migrate deploy` fails with "migration not found" or drift detected.

**Solution**:

```bash
# Check migration status
npx prisma migrate status

# If in a bad state, reset (WARNING: drops all data)
npx prisma migrate reset

# For production, resolve manually:
npx prisma migrate resolve --applied <migration-name>
```

---

## Cost Management Tips

1. **Check AWS Cost Explorer weekly**: Console → Billing → Cost Explorer. Look for unexpected charges.

   From the CLI (uses the Cost Explorer API; if a command fails, retry with `--region us-east-1`):

   ```bash
   aws ce get-cost-and-usage \
     --time-period Start=$(date -u -d '30 days ago' +%Y-%m-%d),End=$(date -u +%Y-%m-%d) \
     --granularity MONTHLY \
     --metrics BlendedCost \
     --group-by Type=DIMENSION,Key=SERVICE
   ```

   On macOS without GNU `date`, use `Start=2025-01-01,End=2025-01-31` style dates manually.

2. **Set multiple budget alerts**:
   ```bash
   # $1 alert
   aws budgets create-budget --account-id $ACCOUNT_ID \
     --budget '{"BudgetName":"one-dollar","BudgetLimit":{"Amount":"1","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST"}' \
     --notifications-with-subscribers '[{"Notification":{"NotificationType":"ACTUAL","ComparisonOperator":"GREATER_THAN","Threshold":80,"ThresholdType":"PERCENTAGE"},"Subscribers":[{"SubscriptionType":"EMAIL","Address":"you@email.com"}]}]'
   ```

3. **Use the Free Tier dashboard**: Console → Billing → Free Tier. Shows how much of each service you've used.

4. **Stop unused resources**:
   ```bash
   # Stop EC2 during off-hours (saves nothing on free tier, but good habit)
   aws ec2 stop-instances --instance-ids $INSTANCE_ID

   # Start it back up
   aws ec2 start-instances --instance-ids $INSTANCE_ID
   ```

5. **Elastic IP charges**: An Elastic IP is **free when attached to a running instance**. If you stop the instance, the IP costs ~$3.65/month. Either release it or keep the instance running.

6. **RDS charges**: The RDS free tier covers 750 hours/month of db.t3.micro. Since a month has ~730 hours, one instance running 24/7 is covered. Do **not** create a second RDS instance.

7. **Delete test resources**: After experimenting with a service, delete it:
   ```bash
   # Delete an RDS snapshot you don't need
   aws rds delete-db-snapshot --db-snapshot-identifier my-test-snapshot

   # Empty and delete an S3 bucket
   aws s3 rm s3://my-test-bucket --recursive
   aws s3api delete-bucket --bucket my-test-bucket
   ```

8. **Tag everything**: Use `Key=Project,Value=assetfolio` tags on all resources. This makes it easy to filter costs in Cost Explorer.

9. **Set up AWS Free Tier alerts**: Console → Billing → Preferences → enable "Free Tier Usage Alerts".

10. **After 12 months**: The free tier expires for EC2, RDS, S3, and CloudFront. Plan to either pay (~$25/month minimum) or migrate to cheaper alternatives (Hetzner, DigitalOcean, Railway, etc.).

11. **Optional EC2 stop/start schedule**: To save hours outside a lab window, use EventBridge rules that invoke a small Lambda with `StopInstances` / `StartInstances` (see the Polish guide *Porady dotyczące zarządzania kosztami* for a full snippet). Remember: a stopped instance still incurs **Elastic IP** charges unless you release the address.

12. **CloudWatch Logs retention**: Avoid infinite retention on busy Lambdas.

    ```bash
    aws logs put-retention-policy \
      --log-group-name /aws/lambda/assetfolio-price-refresher \
      --retention-in-days 7
    ```
