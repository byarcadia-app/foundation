---
"@byarcadia-app/scripts": patch
---

Fix the README's `store shots-export` command to `pnpm --package=playwright@1.65.1 dlx bascripts store shots-export`, which runs. `store price-levels` loads an app's `.ts` rule without Node's `MODULE_TYPELESS_PACKAGE_JSON` warning.
