import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Manifest } from "./sources.ts";

/** The files only an app with analytics holds, each at its path in the app plus `.template`. */
const template = fileURLToPath(new URL("../template/analytics/", import.meta.url));

const files = ["src/infra/analytics/index.ts", "src/infra/analytics/registry.ts"];

/** Text the Starter holds once, and what an app with analytics holds in its place. */
type Edit = { file: string; at: string; becomes: string };

/** `addition` on the lines before, or after, the Starter's `at`. */
const before = (file: string, at: string, addition: string): Edit => ({
  file,
  at,
  becomes: `${addition}${at}`,
});
const after = (file: string, at: string, addition: string): Edit => ({
  file,
  at,
  becomes: `${at}${addition}`,
});

const layout = "src/app/_layout.tsx";
const env = "src/config/env.ts";

const edits: Edit[] = [
  before(
    layout,
    'import { applyStoredColorScheme } from "@/infra/color-scheme";\n',
    'import { startAnalytics, useScreenTracking } from "@/infra/analytics";\n',
  ),
  {
    file: layout,
    at: 'import { Stack } from "expo-router";\n',
    becomes: 'import { Stack, useSegments } from "expo-router";\n',
  },
  after(layout, "\napplyStoredColorScheme();\n", "startAnalytics();\n"),
  after(
    layout,
    "  const screenOptions = useScreenOptions();\n",
    "  useScreenTracking(useSegments());\n",
  ),
  before(
    "src/infra/storage/index.ts",
    "\n});\n",
    '\n  analyticsEnabled: {\n    key: "@starter/analytics-enabled",\n    schema: z.boolean(),\n    default: true,\n  },',
  ),
  before(
    env,
    "  })\n  .parse({\n",
    "    posthogApiKey: z\n      .string()\n      .regex(/^phc_\\w+$/)\n      .optional()\n      .catch(undefined),\n",
  ),
  after(
    env,
    "    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,\n",
    "    posthogApiKey: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,\n",
  ),
  after(
    "oxlint.config.mts",
    '    "expo-haptics": "src/infra/haptics/",\n',
    '    "posthog-react-native": "src/infra/analytics/",\n',
  ),
  before(
    ".ai/primitives.json",
    '    {\n      "id": "infra-storage",\n',
    [
      "    {",
      '      "id": "infra-analytics",',
      '      "name": "Analytics",',
      '      "group": "infra",',
      '      "summary": "PostHog behind the event registry, off without a key or with the switch off",',
      '      "code": ["src/infra/analytics"],',
      '      "docs": ["src/AGENTS.md"]',
      "    },",
      "",
    ].join("\n"),
  ),
];

const envExample = `
# PostHog project API key: phc_<...>. Analytics stays off without it.
EXPO_PUBLIC_POSTHOG_API_KEY=
`;

function apply(directory: string, { file, at, becomes }: Edit): void {
  const path = join(directory, file);
  const parts = readFileSync(path, "utf8").split(at);
  if (parts.length !== 2) {
    throw new Error(
      `starter/${file} does not hold ${JSON.stringify(at)} exactly once, where analytics goes in (tools/new-app/src/analytics.ts)`,
    );
  }
  writeFileSync(path, parts.join(becomes));
}

/**
 * Wires `@byarcadia-app/analytics` into the copy of the Starter at `directory`, before the copy
 * takes the app's name. The key stays empty: the dev gives the app its own.
 */
export function addAnalytics(directory: string): void {
  for (const edit of edits) {
    apply(directory, edit);
  }
  for (const file of files) {
    mkdirSync(dirname(join(directory, file)), { recursive: true });
    writeFileSync(join(directory, file), readFileSync(join(template, `${file}.template`), "utf8"));
  }
  appendFileSync(join(directory, ".env.example"), envExample);
}

/** The Starter's `package.json` with the Package and PostHog, each as the Starter names a version. */
export function withAnalytics(starter: Manifest): Manifest {
  const dependencies = {
    ...starter.dependencies,
    "@byarcadia-app/analytics": "workspace:*",
    "posthog-react-native": "catalog:",
  };
  return {
    ...starter,
    dependencies: Object.fromEntries(
      Object.entries(dependencies).toSorted(([first], [second]) => first.localeCompare(second)),
    ),
  };
}
