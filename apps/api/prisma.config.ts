import { resolve } from "path";
import { defineConfig } from "prisma/config";

try {
  const dotenv = require("dotenv");
  dotenv.config({ path: resolve(__dirname, "../.env") });
  dotenv.config({ path: resolve(__dirname, "../../.env") });
} catch {
  // dotenv unavailable (e.g. production Docker) — env vars provided directly
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
