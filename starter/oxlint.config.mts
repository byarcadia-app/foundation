import oxlintConfig from "@byarcadia-app/oxlint-config";
import { antiSlop } from "@byarcadia-app/oxlint-config/anti-slop";
import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";
import { defineConfig } from "oxlint";

// The Layers of `src/` and their import rules (foundation ADR 0012).
const docs =
  "https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md";

const layers = layerOverrides({
  layers: {
    app: ["providers", "modules", "db", "shared", "infra", "config", "localization"],
    providers: ["modules", "db", "shared", "infra", "config", "localization"],
    modules: ["db", "shared", "infra", "config", "localization"],
    db: ["infra", "config", "localization"],
    shared: ["infra", "config", "localization"],
    infra: ["config", "localization"],
    config: [],
    localization: [],
  },
  entered: ["modules", "infra"],
  enteredWhole: ["db", "config"],
  owners: {
    "@sentry/react-native": "src/infra/error-reporting/",
    "expo-haptics": "src/infra/haptics/",
    "react-native-mmkv": "src/infra/storage/",
  },
  // Sentry starts before any other code: the root layout imports its init past the index.
  deepImports: { "src/app/_layout.tsx": ["@/infra/error-reporting/init"] },
  docs,
});

// The splash colours of `app.config.ts` are read before any theme exists.
const slop = antiSlop({ databaseOwner: "src/db/client.ts", rawColorOff: ["app.config.ts"] });

export default defineConfig({
  extends: [oxlintConfig],
  jsPlugins: slop.jsPlugins,
  rules: { ...slop.rules },
  overrides: [...layers, ...slop.overrides],
  ignorePatterns: [
    "node_modules",
    ".expo",
    "dist",
    "ios",
    "android",
    "references",
    "src/db/migrations",
    ".agents",
    ".claude",
    "expo-env.d.ts",
    // Its `vitest/config` types load Node's globals into the type-aware program.
    "vitest.config.mts",
  ],
});
