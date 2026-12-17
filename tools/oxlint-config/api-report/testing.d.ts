import { OxlintConfig } from "oxlint";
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