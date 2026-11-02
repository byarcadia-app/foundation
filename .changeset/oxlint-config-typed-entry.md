---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** the package name resolves to a typed entry, a JavaScript module, in place of
`preset.json`. A config that imported the package name as JSON drops the import attribute: the
default export holds the same settings.

```js
// before
import oxlintConfig from "@byarcadia-app/oxlint-config" with { type: "json" };
// after
import oxlintConfig from "@byarcadia-app/oxlint-config";
```

The typed entry lets a config in TypeScript extend the preset with no cast. An app on Vite+ extends
it from `lint` in `vite.config.ts`, and an app on oxlint alone from `oxlint.config.mts`:

```ts
import oxlintConfig from "@byarcadia-app/oxlint-config";

export default defineConfig({ extends: [oxlintConfig] });
```

`preset.json` ships at the same path, and a `.oxlintrc.json` extends it by that path.
