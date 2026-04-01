import type { NextConfig } from "next";
import { existsSync } from "fs";
import { resolve } from "path";
import { config as dotenvConfig } from "dotenv";

// Load root .env (single source for all env vars)
const envPath = [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), ".env")].find((p) =>
  existsSync(p),
);
if (envPath) {
  dotenvConfig({ path: envPath });
}

const nextConfig: NextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? 'http://localhost:4000',
    NEXT_PUBLIC_AWS_COGNITO_REGION: process.env.AWS_COGNITO_REGION,
    NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID: process.env.AWS_COGNITO_USER_POOL_ID,
    NEXT_PUBLIC_AWS_COGNITO_CLIENT_ID: process.env.AWS_COGNITO_CLIENT_ID,
    NEXT_PUBLIC_AWS_COGNITO_DOMAIN: process.env.AWS_COGNITO_DOMAIN,
  },
};

export default nextConfig;
