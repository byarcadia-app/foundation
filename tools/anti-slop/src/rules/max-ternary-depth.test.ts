import { RuleTester } from "oxlint/plugins-dev";

import { maxTernaryDepthRule } from "./max-ternary-depth.ts";

const threeDeep = [{ messageId: "tooDeep", data: { depth: "3" } }];

new RuleTester().run("max-ternary-depth", maxTernaryDepthRule, {
  valid: [
    { name: "one ternary", code: "const label = done ? 'Done' : 'Open';" },
    {
      name: "a ternary nested in another",
      code: "const label = done ? 'Done' : started ? 'Started' : 'Open';",
    },
    {
      name: "two levels behind an assertion",
      code: "const label = done ? ((started ? 'Started' : 'Open') as Label) : 'Done';",
    },
    {
      name: "a ternary inside a call, which starts its own count",
      code: "const label = done ? format(started ? 'Started' : queued ? 'Queued' : 'Open') : 'Done';",
    },
  ],
  invalid: [
    {
      name: "a third level in the alternate",
      code: "const label = done ? 'Done' : started ? 'Started' : queued ? 'Queued' : 'Open';",
      errors: threeDeep,
    },
    {
      name: "a third level in parentheses in the consequent",
      code: "const label = done ? (started ? (queued ? 'Queued' : 'Started') : 'Open') : 'Done';",
      errors: threeDeep,
    },
    {
      name: "a third level in the test",
      code: "const label = (done ? started : queued ? waiting : idle) ? 'Busy' : 'Idle';",
      errors: threeDeep,
    },
    {
      name: "a third level behind `as`",
      code: "const label = done ? ((started ? 'Started' : queued ? 'Queued' : 'Open') as Label) : 'Done';",
      errors: threeDeep,
    },
    {
      name: "a third level behind `satisfies`",
      code: "const label = done ? ((started ? 'Started' : queued ? 'Queued' : 'Open') satisfies Label) : 'Done';",
      errors: threeDeep,
    },
    {
      name: "a third level behind a non-null assertion",
      code: "const label = done ? (started ? first : queued ? second : third)! : fallback;",
      errors: threeDeep,
    },
    {
      name: "a third level behind an angle-bracket assertion",
      code: "const label = done ? <Label>(started ? 'Started' : queued ? 'Queued' : 'Open') : 'Done';",
      languageOptions: { parserOptions: { lang: "ts" } },
      errors: threeDeep,
    },
    {
      name: "a chain split by a wrapper, reported once at its outermost ternary",
      code: "const label = done ? ((started ? 'Started' : queued ? 'Queued' : paused ? 'Paused' : 'Open') as Label) : 'Done';",
      errors: [{ messageId: "tooDeep", data: { depth: "4" } }],
    },
  ],
});
