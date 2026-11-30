#!/bin/bash
# Bootstraps the app host: Docker Engine + Compose plugin. The application itself is
# deployed by CI (GitLab CI or GitHub Actions) (docker compose -f docker-compose.ec2.yml pull && up -d).
set -euo pipefail

dnf update -y
dnf install -y docker git
systemctl enable --now docker
usermod -aG docker ec2-user

COMPOSE_VERSION="v2.39.4"
mkdir -p /usr/local/lib/docker/cli-plugins
curl -fsSL "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-x86_64" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

mkdir -p /home/ec2-user/assetfolio
chown ec2-user:ec2-user /home/ec2-user/assetfolio
