import type { NextConfig } from "next";
import { existsSync } from "fs";
import { resolve } from "path";
import { config as dotenvConfig } from "dotenv";

const isE2E = process.env.E2E === "true";

// E2E runs must be hermetic: use the committed fake config instead of a developer's real .env
const envCandidates = isE2E
  ? [resolve(process.cwd(), ".env.e2e")]
  : [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), ".env")];

// Load root .env (single source for all env vars).
// In E2E mode the fake values must win over anything already in the environment – e.g. protected
// CI variables (real API URL / Cognito ids) – protected GitLab variables on master, GitHub repository Variables everywhere.
const envPath = envCandidates.find((p) => existsSync(p));
if (envPath) {
  dotenvConfig({ path: envPath, override: isE2E });
}

const nextConfig: NextConfig = {
  output: 'standalone',
  // Keep E2E builds apart so they never overwrite the regular dev/prod output
  distDir: isE2E ? ".next-e2e" : ".next",
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000',
    NEXT_PUBLIC_AWS_COGNITO_REGION: process.env.AWS_COGNITO_REGION,
    NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID: process.env.AWS_COGNITO_USER_POOL_ID,
    NEXT_PUBLIC_AWS_COGNITO_CLIENT_ID: process.env.AWS_COGNITO_CLIENT_ID,
    NEXT_PUBLIC_AWS_COGNITO_DOMAIN: process.env.AWS_COGNITO_DOMAIN,
    NEXT_PUBLIC_AUTH_MODE: process.env.AUTH_MODE ?? "cognito",
  },
};

export default nextConfig;
