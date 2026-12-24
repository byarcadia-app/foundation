import type en from "./en/translation.json";

// English is the source of the keys: `t` accepts exactly the keys of `en`.
declare module "i18next" {
  // Module augmentation only works with an interface.
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}
