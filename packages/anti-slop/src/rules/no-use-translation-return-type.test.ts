import { RuleTester } from "oxlint/plugins-dev";

import { noUseTranslationReturnTypeRule } from "./no-use-translation-return-type.ts";

const errors = [{ messageId: "useTranslationReturnType" }];

new RuleTester().run("no-use-translation-return-type", noUseTranslationReturnTypeRule, {
  valid: [
    {
      name: "TFunction from i18next",
      code: 'import type { TFunction } from "i18next"; function label(t: TFunction) {}',
    },
    {
      name: "UseTranslationResponse indexed by t",
      code: 'import type { UseTranslationResponse } from "react-i18next"; type T = UseTranslationResponse<"translation", undefined>["t"];',
    },
    {
      name: "ReturnType of another hook",
      code: 'import { useState } from "react"; type S = ReturnType<typeof useState>;',
    },
  ],
  invalid: [
    {
      name: "indexed by t",
      code: 'import { useTranslation } from "react-i18next"; type T = ReturnType<typeof useTranslation>["t"];',
      errors,
    },
    {
      name: "a destructured parameter",
      code: 'import { useTranslation } from "react-i18next"; function label({ t }: ReturnType<typeof useTranslation>) {}',
      errors,
    },
    {
      name: "an alias indexed later",
      code: 'import { useTranslation } from "react-i18next"; type R = ReturnType<typeof useTranslation>; type T = R["t"];',
      errors,
    },
  ],
});
