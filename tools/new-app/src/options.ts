import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { parseManifest } from "@byarcadia-app/tool-shared/units";
import * as z from "zod/mini";

import { git } from "./process.ts";
import { holds, show } from "./sources.ts";
import type { Manifest } from "./sources.ts";

/** How an app that sells earns, as `--payments` takes it. */
export const paymentsModels = [
  "lifetime",
  "lifetime-rescue",
  "subscription",
  "subscription-rescue",
] as const;

export type PaymentsModel = (typeof paymentsModels)[number];

/** What an app holds beyond the Starter. An option left out leaves no trace in it. */
export type AppOptions = {
  /** Whether the app is made with `@byarcadia-app/analytics`. */
  analytics?: boolean | undefined;
  /** How the app earns, through `@byarcadia-app/payments`. */
  payments?: PaymentsModel | undefined;
  /** Whether the app starts with a Home Screen widget. */
  widgets?: boolean | undefined;
  /** Whether the app starts with a Live Activity. */
  liveActivity?: boolean | undefined;
  /** Whether the app is made with `@byarcadia-app/backup`. */
  backup?: boolean | undefined;
};

/** The model `value` names, or an error that lists them. */
export function paymentsModelOf(value: string | undefined): PaymentsModel | undefined {
  const model = paymentsModels.find((name) => name === value);
  if (value !== undefined && model === undefined) {
    const values = new Intl.ListFormat("en-GB", { type: "disjunction" }).format(paymentsModels);
    throw new Error(`${JSON.stringify(value)} is no value of --payments: ${values}`);
  }
  return model;
}

/** Where a commit holds what each option adds to the Starter. */
const templates = "tools/new-app/template";

const editsOf = (folder: string): string => `${templates}/${folder}/edits.json`;

/** What an app of `model` sells: the first part of its `paymentsDoc`, whose rest every model shares. */
const modelDoc = (model: PaymentsModel): string =>
  `${templates}/payments/models/${model}.md.template`;

const paymentsDoc = "docs/agents/payments.md";

type Addition = {
  /** The folder of `templates` with its new files and its `edits.json`. */
  folder: string;
  /** Each as the Starter names a version. */
  dependencies: Record<string, string>;
};

/** What `options` add, in order: a later one may edit what an earlier one added. */
function additionsOf({
  analytics = false,
  payments,
  widgets = false,
  liveActivity = false,
  backup = false,
}: AppOptions): Addition[] {
  const sells = payments !== undefined;
  return [
    ...(analytics
      ? [
          {
            folder: "analytics",
            dependencies: {
              "@byarcadia-app/analytics": "workspace:*",
              "posthog-react-native": "catalog:",
            },
          },
        ]
      : []),
    ...(sells
      ? [
          {
            folder: "payments",
            dependencies: {
              "@byarcadia-app/payments": "workspace:*",
              "react-native-purchases": "catalog:",
            },
          },
        ]
      : []),
    // The purchase events, which only an app with both can track.
    ...(analytics && sells ? [{ folder: "payments-analytics", dependencies: {} }] : []),
    // The one target and app group, which a widget and a Live Activity share.
    ...(widgets || liveActivity
      ? [
          {
            folder: "widget-extension",
            dependencies: { "@expo/ui": "catalog:", "expo-widgets": "catalog:" },
          },
        ]
      : []),
    ...(widgets ? [{ folder: "widgets", dependencies: {} }] : []),
    ...(liveActivity ? [{ folder: "live-activity", dependencies: {} }] : []),
    ...(backup
      ? [
          {
            folder: "backup",
            dependencies: {
              "@byarcadia-app/backup": "workspace:*",
              "react-native-cloud-storage": "catalog:",
            },
          },
        ]
      : []),
  ];
}

/** The repository, and the commit of it an app is read from. */
type Source = { root: string; ref: string };

/** The option of `options` that `ref` does not hold, by the name of its flag. */
export function missingOption(
  {
    analytics = false,
    payments,
    widgets = false,
    liveActivity = false,
    backup = false,
  }: AppOptions,
  { root, ref }: Source,
): string | undefined {
  // Each flag, and the file its option cannot do without.
  const needed: Record<string, string | undefined> = {
    analytics: analytics ? editsOf("analytics") : undefined,
    payments: payments === undefined ? undefined : modelDoc(payments),
    widgets: widgets ? editsOf("widgets") : undefined,
    "live-activity": liveActivity ? editsOf("live-activity") : undefined,
    backup: backup ? editsOf("backup") : undefined,
  };
  return Object.keys(needed).find((flag) => {
    const file = needed[flag];
    return file !== undefined && !holds(root, ref, file);
  });
}

const editsSchema = z.array(z.object({ file: z.string(), at: z.string(), becomes: z.string() }));

/** Applies each edit of the file `edits`: text the app holds once, and what takes its place. */
function applyEdits(directory: string, edits: string, { root, ref }: Source): void {
  for (const { file, at, becomes } of parseManifest(editsSchema, edits, show(root, ref, edits))) {
    const path = join(directory, file);
    const parts = readFileSync(path, "utf8").split(at);
    if (parts.length !== 2) {
      throw new Error(
        `${file} of the new app does not hold ${JSON.stringify(at)} exactly once, where an option goes in (${edits})`,
      );
    }
    writeFileSync(path, parts.join(becomes));
  }
}

/**
 * Wires `options` into the copy of the Starter at `directory`, before the copy takes the app's name.
 * The edits and the new files are read at `ref`, as the Starter is, so they match it.
 */
export function addOptions(directory: string, options: AppOptions, { root, ref }: Source): void {
  for (const { folder } of additionsOf(options)) {
    const added = `${templates}/${folder}`;
    applyEdits(directory, editsOf(folder), { root, ref });
    // Each new file lies at its path in the app, plus `.template`.
    const paths = ["src", "docs"].map((path) => `${added}/${path}/`);
    const files = git(root, ["ls-tree", "-r", "--name-only", ref, "--", ...paths]);
    for (const file of files.split("\n")) {
      const path = join(directory, file.slice(added.length + 1, -".template".length));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, show(root, ref, file));
    }
  }
  if (options.payments !== undefined) {
    const doc = join(directory, paymentsDoc);
    const shared = readFileSync(doc, "utf8");
    writeFileSync(doc, `${show(root, ref, modelDoc(options.payments))}\n${shared}`);
  }
}

/** The Starter's `package.json` with what `options` depend on. */
export function withOptions(starter: Manifest, options: AppOptions): Manifest {
  const added = additionsOf(options).flatMap(({ dependencies }) => Object.entries(dependencies));
  return {
    ...starter,
    dependencies: Object.fromEntries(
      [...Object.entries(starter.dependencies ?? {}), ...added].toSorted(([first], [second]) =>
        first.localeCompare(second),
      ),
    ),
  };
}
