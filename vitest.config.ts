import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // One project per Package. A Package adds its own vitest config only when it needs a setup.
    projects: ["packages/*"],
  },
});
