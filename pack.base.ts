import type { UserConfig } from "vite-plus/pack";

// Every Package spreads this into `pack` in its `vite.config.ts` and adds its own `entry`.
export const base: UserConfig = {
  format: "esm",
  platform: "neutral",
  // Oxc, never the TypeScript API: an export without an explicit type fails the build.
  dts: { generator: "oxc" },
  // Writes `exports` into the Package's package.json; commit the result.
  exports: true,
  // Nothing from node_modules may be bundled: React, React Native and native modules stay peers.
  deps: { onlyBundle: [] },
  // Packs the Package and checks what npm would serve.
  publint: true,
  failOnWarn: true,
};
