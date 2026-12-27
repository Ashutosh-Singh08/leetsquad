import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Empty while only generating the client (e.g. `npm install` in CI).
    url: process.env.DATABASE_URL ?? "",
  },
});
