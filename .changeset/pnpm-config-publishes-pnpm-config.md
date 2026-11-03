---
"@byarcadia-app/pnpm-config": patch
---

The published `package.json` keeps the `pnpm.config` field, which names `config.yaml`. Without it
pnpm refuses the Tool as a config dependency with `ERR_PNPM_INVALID_CONFIG_DEPENDENCY_ENTRY`, so
0.1.0 cannot be used. pnpm keeps the field when it packs from 12.16.0, the version Foundation packs
the Tool with.
