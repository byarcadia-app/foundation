import { defineConfig } from "drizzle-kit";

// From `packages/database`: `pnpm exec drizzle-kit generate --config test/fixture/drizzle.config.ts`.
// `driver: "expo"` makes it write `migrations/migrations.js`, the object the migration gate takes.
export default defineConfig({
  dialect: "sqlite",
  driver: "expo",
  schema: "./test/fixture/schema.ts",
  out: "./test/fixture/migrations",
});
