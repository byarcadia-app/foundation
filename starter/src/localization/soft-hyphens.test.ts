import { softHyphenFaults } from "@byarcadia-app/i18n/testing";
import { describe, expect, it } from "vitest";

import de from "./de/translation.json";
import en from "./en/translation.json";
import pl from "./pl/translation.json";

// A text that is exported, shared or saved goes under `offScreen`: the `byarcadia-app-i18n` skill.
describe.each([
  ["de", de],
  ["en", en],
  ["pl", pl],
])("the long words in %s", (_, bundle) => {
  it("take a soft hyphen on the screen, and none where they leave it", () => {
    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([]);
  });
});
