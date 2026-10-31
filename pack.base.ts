import type { UserConfig } from "vite-plus/pack";

// Every Package and Tool spreads this into `pack` in its `vite.config.ts` and adds its `entry`.
export const base: UserConfig = {
  format: "esm",
  platform: "neutral",
  // Oxc, never the TypeScript API: an export without an explicit type fails the build.
  dts: { generator: "oxc" },
  // Writes `exports` into its package.json; commit the result.
  exports: true,
  // Nothing from node_modules may be bundled: React, React Native and native modules stay peers.
  deps: { onlyBundle: [] },
  // Packs it and checks what npm would serve.
  publint: true,
  failOnWarn: true,
};
