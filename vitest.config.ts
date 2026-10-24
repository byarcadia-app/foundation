import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    // One project per Package. A Package adds its own vitest config only when it needs a setup.
    projects: ["packages/*"],
  },
});
