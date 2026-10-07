import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

// Each RuleTester case becomes a vitest test, and every case parses as TSX unless it says otherwise.
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.setDefaultConfig({ languageOptions: { parserOptions: { lang: "tsx" } } });
