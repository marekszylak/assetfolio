import type { NextConfig } from "next";
import { resolve } from "path";

// Load root .env (single source for all env vars)
require("dotenv").config({
  path: [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), ".env")].find(
    (p) => require("fs").existsSync(p)
  ),
});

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
