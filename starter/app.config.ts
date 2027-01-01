import type { ExpoConfig } from "expo/config";

import { env } from "./src/config/env.ts";

const BUNDLE_ID = "com.byarcadia.starter";
const NAME = "Starter";

// The three variants install side by side; `production` sets no `APP_VARIANT`.
const VARIANTS: Record<string, { suffix: string; label: string }> = {
  development: { suffix: ".dev", label: " (Dev)" },
  preview: { suffix: ".preview", label: " (Preview)" },
};

const variant = VARIANTS[process.env.APP_VARIANT ?? ""];

// On stderr: `expo config --json` prints the config on stdout.
const unset = Object.entries(env).flatMap(([field, value]) => (value ? [] : [field]));
if (process.env.EAS_BUILD && process.env.APP_VARIANT !== "development" && unset.length > 0) {
  console.warn(
    `The build goes on with these fields of env unset or malformed: ${unset.join(", ")}`,
  );
}

const config: ExpoConfig = {
  name: `${NAME}${variant?.label ?? ""}`,
  slug: "starter",
  version: "1.0",
  orientation: "portrait",
  scheme: "starter",
  userInterfaceStyle: "automatic",
  platforms: ["ios"],
  ios: {
    bundleIdentifier: `${BUNDLE_ID}${variant?.suffix ?? ""}`,
    supportsTablet: false,
    // The lowest iOS the app runs on: the spec, the build and the simulator checks all take it from here.
    deploymentTarget: "17.0",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  plugins: [
    // Without it any link to `_sitemap` opens the router's own page, which ends a Release build.
    ["expo-router", { sitemap: false }],
    ["expo-localization", { supportedLocales: { ios: ["en", "de", "pl"] } }],
    // Uploads source maps and dSYMs from Release builds with `SENTRY_AUTH_TOKEN`; a build without one
    // fails unless `SENTRY_DISABLE_AUTO_UPLOAD` or `SENTRY_ALLOW_FAILURE` is true.
    [
      "@sentry/react-native/expo",
      { url: "https://de.sentry.io/", organization: "byarcadia", project: "starter" },
    ],
    ["expo-splash-screen", { backgroundColor: "#ffffff", dark: { backgroundColor: "#000000" } }],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
