import { OxlintConfig } from "oxlint";
type Folders = {
  /** The root of the app, which holds `src/`. */
  readonly root: string;
  /**
   * The folders an app has yet to split, each with its trailing `/` and the number of files beside
   * each other in it, tests aside. For `src/shared/` they are the files outside a topic folder. The
   * number only goes down.
   */
  readonly crowded?: Readonly<Record<string, number>>;
};
/**
 * What breaks the layout of ADR 0012 inside the folders of `src/modules/`, `src/infra/` and
 * `src/shared/`, one line each. An app's test expects none.
 */
export declare const folderProblems: ({ root, crowded }: Folders) => string[];
type Routes = {
  /** The root of the app, which holds `src/app/`. */
  readonly root: string;
};
/**
 * Each layout of `src/app/` that gives a detail screen a `dangerouslySingular` that ignores the
 * params, one line each: a screen shown for a second id then goes back to the first one. An app's
 * test expects none.
 */
export declare const routeProblems: ({ root }: Routes) => string[];
/** One import of a fixture file; `refused` is a part of the message oxlint refuses it with. */
export type Import = {
  readonly file: string;
  readonly from: string;
  /** The name it imports; `value` unless a pair takes only some names. */
  readonly name?: string;
  readonly refused?: string;
};
/** What oxlint said of one `Import`: `refusals` are the help texts of each refusal on its line. */
export type Verdict = {
  readonly import: Import;
  /** `${file} imports|may not import ${name} from ${from}`, fit for a test title. */
  readonly title: string;
  readonly refusals: readonly string[];
  /** Refused with a message that holds `refused`, or let through when `refused` is absent. */
  readonly ok: boolean;
};
/**
 * Lints one fixture file for each import of `imports`, one import a line, with the
 * `no-restricted-imports` rule of `config`'s overrides alone, and tells for each whether oxlint
 * refused it as the entry says. A test asserts `ok`, or `refusals` for the message.
 */
export declare const lintImports: (config: Pick<OxlintConfig, "overrides">, imports: readonly Import[]) => Verdict[];
export type { Folders, Routes };