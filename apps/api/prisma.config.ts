import { config } from "dotenv";
import { resolve } from "path";
import { defineConfig } from "prisma/config";

// Ładuje root .env (jedno miejsce), potem lokalne nadpisania
config({ path: resolve(__dirname, "../.env") });
config({ path: resolve(__dirname, "../../.env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
