// The detail screens of an app's routes, as Expo Router reads them: oxlint judges one file and knows
// no route, so an app runs this as a test.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Where a screen of a navigator starts. */
const screenStart = /(?=<(?:Stack|Tabs|Drawer)\.Screen\b)/;

/** The name of a route with an id. */
const detailName = /\bname="[^"]*\[/;

/**
 * A function that leaves out its second argument, the params, cannot tell one id from another. It
 * may name the type it returns.
 */
const ignoresId = /\bdangerouslySingular=\{\s*\([^,)]*\)(?:\s*:\s*[\w.]+)?\s*=>/;

export type Routes = {
  /** The root of the app, which holds `src/app/`. */
  readonly root: string;
};

/**
 * Each layout of `src/app/` that gives a detail screen a `dangerouslySingular` that ignores the
 * params, one line each: a screen shown for a second id then goes back to the first one. An app's
 * test expects none.
 */
export const routeProblems = ({ root }: Routes): string[] => {
  const app = join(root, "src/app");

  return globSync("**/_layout*.tsx", { cwd: app })
    .toSorted()
    .filter((layout) =>
      readFileSync(join(app, layout), "utf8")
        .split(screenStart)
        .some((screen) => detailName.test(screen) && ignoresId.test(screen)),
    )
    .map(
      (layout) =>
        `src/app/${layout} gives a detail screen a \`dangerouslySingular\` that ignores the params, so a second id goes back to the first screen: build the name from the id.`,
    );
};
