import { createColorScheme } from "#src/index.ts";
import type { ColorScheme, ColorSchemeControls } from "#src/index.ts";
import { launchUniwind } from "#test/uniwind.ts";
import type { SystemScheme } from "#test/uniwind.ts";

type Launch = { stored?: ColorScheme; systemScheme?: SystemScheme };

/** An app as it launches: the choice it stored last session, kept in memory, and Uniwind untouched. */
export function launchApp({
  stored = "system",
  systemScheme = "light",
}: Launch = {}): ColorSchemeControls & {
  readStored: () => ColorScheme;
} {
  launchUniwind(systemScheme);
  let value = stored;
  const controls = createColorScheme({
    storage: {
      read: () => value,
      write: (scheme) => {
        value = scheme;
      },
    },
  });
  return { ...controls, readStored: () => value };
}
