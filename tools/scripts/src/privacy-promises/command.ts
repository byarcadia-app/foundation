import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

import * as z from "zod/mini";

import { LANGUAGES, plain, privacyPromises, type Language } from "./phrases.ts";
import { textsOfCode, textsOfMarkdown, textsSchema, type Text } from "./texts.ts";

const BUNDLES = "src/localization";
const EXCEPTIONS = ".ai/privacy-promises.json";
const LISTING = ["store/listing/app-info", "store/listing/version"];
const REVIEW = "store/review";
const APP_CONFIGS = ["app.config.ts", "app.config.js", "app.json"];

const filled = z.string().check(z.trim(), z.minLength(1, "is empty"));
const exceptionsSchema = z.strictObject({
  exceptions: z.optional(
    z.array(z.strictObject({ file: filled, key: filled, sentence: filled, reason: filled })),
  ),
  // The languages without phrases whose texts a person reads instead.
  unchecked: z.optional(z.array(z.strictObject({ language: filled, reason: filled }))),
});
type Parsed = z.infer<typeof exceptionsSchema>;
type ExceptionsFile = { [Key in keyof Parsed]-?: NonNullable<Parsed[Key]> };
type Exception = ExceptionsFile["exceptions"][number];

function read(root: string, file: string): string {
  return readFileSync(join(root, file), "utf8");
}

function readJson<Schema extends z.ZodMiniType>(
  root: string,
  file: string,
  schema: Schema,
): z.infer<Schema> {
  try {
    const parsed = schema.safeParse(JSON.parse(read(root, file)));
    if (parsed.success) {
      return parsed.data;
    }
    const [issue] = parsed.error.issues;
    throw new Error(`${issue?.path.join(".") ?? ""}: ${issue?.message ?? ""}`);
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    });
  }
}

function filesIn(root: string, dir: string, extension: string): string[] {
  if (!existsSync(join(root, dir))) {
    return [];
  }
  return readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })
    .map((name) => posix.join(dir, name.replaceAll("\\", "/")))
    .filter((file) => file.endsWith(extension))
    .sort();
}

/**
 * The language the path of a text file names, such as `de` in `app-info/de-DE.json`. A two-letter
 * name can also be a topic, as in `en/ui.json`, so a language with phrases comes before another.
 */
function codeOf(file: string): string | undefined {
  const codes = file
    .replace(/\.json$/, "")
    .split("/")
    .filter((part) => /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/.test(part))
    .map((part) => part.slice(0, 2));
  return codes.findLast(isLanguage) ?? codes[0];
}

type Source = { file: string; texts: Text[]; code?: string | undefined };

/** The app config's own texts, and the JSON files it names, such as those of `locales`. */
function configSources(root: string): Source[] {
  return APP_CONFIGS.filter((file) => existsSync(join(root, file))).flatMap((file) => {
    const source = read(root, file);
    const named = [...source.matchAll(/["'](?:\.\/)?([\w./-]+\.json)["']/g)]
      .map(([, path = ""]) => posix.normalize(path))
      .filter((path) => path !== "package.json" && existsSync(join(root, path)));
    return [
      {
        file,
        texts: file.endsWith(".json") ? readJson(root, file, textsSchema) : textsOfCode(source),
      },
      ...named.map((path) => jsonSource(root, path)),
    ];
  });
}

function jsonSource(root: string, file: string): Source {
  return { file, texts: readJson(root, file, textsSchema), code: codeOf(file) };
}

function sourcesOf(root: string): Source[] {
  const bundles = filesIn(root, BUNDLES, ".json");
  if (bundles.length === 0) {
    throw new Error(`no translations in ${BUNDLES}: run it from the root of the app`);
  }
  const all = [
    ...[...bundles, ...LISTING.flatMap((dir) => filesIn(root, dir, ".json"))].map((file) =>
      jsonSource(root, file),
    ),
    ...configSources(root),
    ...filesIn(root, REVIEW, ".md").map((file) => ({
      file,
      texts: textsOfMarkdown(read(root, file)),
    })),
  ];
  // The app config may name a file that stands among the bundles.
  return [...new Map(all.map((source) => [source.file, source])).values()];
}

function readExceptions(root: string): ExceptionsFile {
  const { exceptions = [], unchecked = [] } = existsSync(join(root, EXCEPTIONS))
    ? readJson(root, EXCEPTIONS, exceptionsSchema)
    : {};
  return { exceptions, unchecked };
}

function isLanguage(code: string): code is Language {
  return LANGUAGES.some((language) => language === code);
}

/**
 * `bascripts privacy-promises`: holds the texts of the app at `root` to what the app itself does with
 * a person's data. Returns 1 on a promise no exception covers, on a language with neither phrases nor
 * a person to read it, and on an entry of the exceptions file that covers nothing.
 */
export function privacyPromisesCheck(root: string): number {
  const { exceptions, unchecked } = readExceptions(root);
  const sources = sourcesOf(root);
  const used = new Set<Exception>();
  // Each language without phrases, and the files that hold its texts.
  const unknown = new Map<string, string[]>();
  const problems: string[] = [];

  for (const { file, texts, code } of sources) {
    const language = code !== undefined && isLanguage(code) ? code : undefined;
    if (code !== undefined && language === undefined) {
      unknown.set(code, [...(unknown.get(code) ?? []), file]);
    }
    for (const { key, text, line } of texts) {
      for (const { sentence, holds } of privacyPromises(text, language)) {
        const covering = exceptions.filter(
          (exception) =>
            exception.file === file &&
            plain(exception.key) === plain(key) &&
            plain(exception.sentence) === sentence,
        );
        for (const exception of covering) {
          used.add(exception);
        }
        if (covering.length === 0) {
          const place = line === undefined ? file : `${file}:${line}`;
          problems.push(`${place} ${plain(key)}\n  says: ${sentence}\n  holds: ${holds}`);
        }
      }
    }
  }

  const found = problems.length;
  for (const exception of exceptions.filter((each) => !used.has(each))) {
    problems.push(
      `${EXCEPTIONS}: no promise in ${exception.file} ${exception.key} says "${exception.sentence}": take the exception out`,
    );
  }
  const leftToAPerson = new Set(unchecked.map(({ language }) => language));
  for (const [code, files] of unknown) {
    if (!leftToAPerson.has(code)) {
      problems.push(
        `UNCHECKED ${code}: no phrases for this language, so this is not a pass (${files.join(", ")})\n  have a person who reads it check these texts, then add {"language": "${code}", "reason": …} to "unchecked" in ${EXCEPTIONS}`,
      );
    }
  }
  for (const code of leftToAPerson) {
    if (!unknown.has(code)) {
      problems.push(
        `${EXCEPTIONS}: no text is left unchecked in "${code}": take it out of "unchecked"`,
      );
    }
  }
  if (problems.length === 0) {
    const counts = `files read: ${sources.length}, exceptions: ${exceptions.length}`;
    console.log(
      unknown.size === 0
        ? `privacy-promises: ${counts}, no promise left`
        : `privacy-promises: ${counts}, UNCHECKED, left to a person: ${[...unknown.keys()].join(", ")}; no promise left in the other texts`,
    );
    return 0;
  }
  console.error(problems.join("\n"));
  if (found > 0) {
    console.error(
      `privacy-promises: a text says what the app itself does, never what the phone or a report does. "holds" is an example: write it for the app's own data, and only when the code bears it out. A sentence that only looks like a promise goes into ${EXCEPTIONS} with its file, key, sentence and reason.`,
    );
  }
  return 1;
}
