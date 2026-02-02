import type { NextConfig } from "next";
import { resolve } from "path";

// Ładuje root .env (jedno miejsce na wszystkie zmienne)
require("dotenv").config({
  path: [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), ".env")].find(
    (p) => require("fs").existsSync(p)
  ),
});

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_AWS_COGNITO_REGION: process.env.AWS_COGNITO_REGION,
    NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID: process.env.AWS_COGNITO_USER_POOL_ID,
    NEXT_PUBLIC_AWS_COGNITO_CLIENT_ID: process.env.AWS_COGNITO_CLIENT_ID,
    NEXT_PUBLIC_AWS_COGNITO_DOMAIN: process.env.AWS_COGNITO_DOMAIN,
  },
};

export default nextConfig;
