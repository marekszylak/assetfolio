# Assetfolio – AWS infrastructure (Terraform)

Infrastructure as Code for the production / staging environment described in
[`docs/DEPLOYMENT.md`](../../docs/DEPLOYMENT.md): a single Docker host behind Cloudflare,
a managed PostgreSQL database and Cognito for authentication.

```mermaid
flowchart LR
  user([Browser]) -->|HTTPS| cf[Cloudflare]
  cf --> eip[Elastic IP]
  subgraph VPC
    subgraph Public subnet
      ec2["EC2 app host<br/>Docker Compose: client · api · redis"]
    end
    subgraph Private subnets
      rds[(RDS PostgreSQL 16)]
    end
  end
  eip --> ec2
  ec2 -->|5432, TLS only| rds
  ec2 -. JWKS .-> cognito[Cognito User Pool]
  user -. sign-in .-> cognito
  cw[CloudWatch alarms] --> sns[SNS → e-mail]
```

## Modules

| Module | Resources | Notes |
| --- | --- | --- |
| `network` | VPC, 2 public + 2 private subnets, IGW, route tables | RDS subnets have no internet route; default SG locked down |
| `app-host` | EC2 (Amazon Linux 2023), Elastic IP, SG, IAM role | IMDSv2 only, encrypted gp3, SSM Session Manager instead of SSH keys |
| `database` | RDS PostgreSQL, subnet / parameter group, SG | Password generated & stored in Secrets Manager, `rds.force_ssl`, backups, PI, enhanced monitoring |
| `cognito` | User pool, Hosted UI domain, SPA client, optional Google IdP | No client secret (public SPA), SRP + code flow, token revocation |
| `monitoring` | SNS topic, CloudWatch alarms | EC2 status / CPU, RDS CPU / free storage |

## Usage

```bash
cd infra/terraform

# 1. Remote state (S3 bucket must exist; locking uses S3 lock files – no DynamoDB table)
cp backend/staging.s3.tfbackend.example backend/staging.s3.tfbackend   # fill in the bucket
terraform init -backend-config=backend/staging.s3.tfbackend

# 2. Plan / apply an environment
export TF_VAR_google_client_secret=...   # optional, never committed
terraform plan  -var-file=envs/staging.tfvars -out=staging.tfplan
terraform apply staging.tfplan

# 3. Wire outputs into the app
terraform output cognito_user_pool_id
terraform output -raw db_endpoint
```

`DATABASE_URL` is assembled on the host from `db_endpoint` and the secret in
`db_master_user_secret_arn` (the instance role may read only that secret).

## Quality gates

Run locally or in CI (`infra:*` jobs in `.gitlab-ci.yml` and `.github/workflows/ci.yml`):

```bash
terraform fmt -check -recursive
terraform init -backend=false && terraform validate
checkov -d . --framework terraform   # 0 failed; 4 skips are documented inline with #checkov:skip
```
