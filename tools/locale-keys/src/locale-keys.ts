import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { parseSync, Visitor } from "oxc-parser";
import type { Expression, StringLiteral } from "oxc-parser";
import * as z from "zod/mini";

const LOCALES = "src/localization";

export type Outcome = { ok: boolean; lines: string[] };

// i18next resolves `t("items", { count })` to `items_one` or `items_other`, by the language's rules.
const PLURAL = /_(zero|one|two|few|many|other)$/;
// `${prefix}.name` could build any key, so only a template that starts with a fixed segment reads one.
const FIXED_SEGMENT = /^[A-Za-z]\w*\./;

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function isStringLiteral(node: Expression): node is StringLiteral {
  return node.type === "Literal" && typeof node.value === "string";
}

/** What the code under `src/` reads: its string literals, and a pattern per template it can match. */
type Readers = { literals: Set<string>; templates: RegExp[] };

function readCode(root: string): Readers {
  const literals = new Set<string>();
  const templates: RegExp[] = [];
  const visitor = new Visitor({
    Literal(node) {
      if (isStringLiteral(node)) {
        literals.add(node.value);
      }
    },
    TemplateLiteral({ quasis, expressions }) {
      const [head, ...spans] = quasis.map(({ value }) => value.cooked ?? value.raw);
      if (expressions.length === 0) {
        literals.add(head ?? "");
      } else if (head !== undefined && FIXED_SEGMENT.test(head)) {
        const pattern = spans.reduce((source, span) => `${source}.+${escape(span)}`, escape(head));
        templates.push(new RegExp(`^${pattern}$`));
      }
    },
  });
  // A declaration reads nothing at runtime, and i18next-cli's names every key.
  const files = readdirSync(join(root, "src"), { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts"),
    )
    .map((entry) => join(entry.parentPath, entry.name));
  for (const file of files) {
    const { program, errors } = parseSync(file, readFileSync(file, "utf8"));
    const [error] = errors;
    if (error !== undefined) {
      throw new Error(`\`${relative(root, file)}\` does not parse: ${error.message}`);
    }
    visitor.visit(program);
  }
  return { literals, templates };
}

function isRead({ literals, templates }: Readers, key: string): boolean {
  const base = key.replace(PLURAL, "");
  return (
    literals.has(key) ||
    literals.has(base) ||
    templates.some((template) => template.test(key) || template.test(base))
  );
}

const keysSchema = z.record(z.string(), z.json());
const textSchema = z.string();

// One recursive schema would name only the top key of a bad branch, since zod reports a union's
// failure where the union starts; each level parses its own values, so the path is exact.
/** The dotted path of each text in a bundle, which holds text or nested keys and nothing else. */
function keysOf(
  file: string,
  node: Record<string, z.core.util.JSONType>,
  path: string[] = [],
): string[] {
  return Object.entries(node).flatMap(([name, value]) => {
    const here = [...path, name];
    if (textSchema.safeParse(value).success) {
      return [here.join(".")];
    }
    const nested = keysSchema.safeParse(value);
    if (!nested.success) {
      throw new Error(`\`${file}\` holds neither text nor nested keys at \`${here.join(".")}\`.`);
    }
    return keysOf(file, nested.data, here);
  });
}

function readBundle(root: string, path: string): string[] {
  const file = join(LOCALES, path);
  const text = readFileSync(join(root, file), "utf8");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`\`${file}\` is not JSON: ${reason}`, { cause: error });
  }
  const parsed = keysSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`\`${file}\` holds no object of keys.`);
  }
  return keysOf(file, parsed.data);
}

/** Each bundle under `src/localization`, `<language>/<namespace>.json`, by its path there. */
function bundles(root: string): string[] {
  const locales = join(root, LOCALES);
  const paths = existsSync(locales)
    ? readdirSync(locales, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry) =>
          readdirSync(join(locales, entry.name))
            .filter((name) => name.endsWith(".json"))
            .map((name) => join(entry.name, name)),
        )
        .toSorted()
    : [];
  if (paths.length === 0) {
    throw new Error(
      `\`${LOCALES}\` holds no bundle, \`<language>/<namespace>.json\`; run locale-keys at the root of an app that keeps its bundles there.`,
    );
  }
  return paths;
}

export function localeKeys(root: string): Outcome {
  const paths = bundles(root);
  const readers = readCode(root);
  const unread = new Map<string, string[]>();
  let keyCount = 0;
  for (const path of paths) {
    const keys = readBundle(root, path);
    keyCount += keys.length;
    for (const key of keys) {
      if (!isRead(readers, key)) {
        unread.set(key, [...(unread.get(key) ?? []), path]);
      }
    }
  }
  if (unread.size > 0) {
    return {
      ok: false,
      lines: [
        ...[...unread]
          .toSorted(([a], [b]) => a.localeCompare(b))
          .map(([key, held]) => `${key} is read by nothing in src/ (${held.join(", ")}).`),
        `${unread.size} key(s) nothing reads; delete them as text, never through a JSON round-trip.`,
        "a key built at runtime is read only when its template starts with a fixed segment: `knowledge.exercises.${id}.name`, never `${prefix}.name`.",
      ],
    };
  }
  return {
    ok: true,
    lines: [
      `${keyCount} key(s) in ${paths.length} bundle(s), each read from src/ (${readers.templates.length} template reader(s)).`,
    ],
  };
}
