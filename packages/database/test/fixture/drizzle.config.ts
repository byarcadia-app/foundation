import { defineConfig } from "drizzle-kit";

// From `packages/database`: `pnpm exec drizzle-kit generate --config test/fixture/drizzle.config.ts`.
export default defineConfig({
  dialect: "sqlite",
  schema: "./test/fixture/schema.ts",
  out: "./test/fixture/migrations",
});
