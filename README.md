# @byarcadia-app/foundation

Open-source building blocks shared by byArcadia's Expo apps, published to npm under the
`@byarcadia-app/*` scope. Each Package lives in `packages/` and is versioned on its own.

## Requirements

Node 24 and pnpm 11 (the exact version is pinned in `packageManager`).

## Commands

| command          | what it does                                                            |
| ---------------- | ----------------------------------------------------------------------- |
| `pnpm check`     | the quality gate: lint, format, typecheck, test, build                  |
| `pnpm lint`      | builds `anti-slop`, then oxlint with type-aware rules; `lint:fix` fixes |
| `pnpm format`    | oxfmt check; `format:fix` writes                                        |
| `pnpm typecheck` | `tsc` over the root configs and every Package                           |
| `pnpm test`      | vitest, one project per Package                                         |
| `pnpm build`     | tsdown per Package: ESM + `.d.ts`, `exports` written, publint checked   |
| `pnpm changeset` | record a change a Consumer App can observe                              |

## Adding a Package

1. Create `packages/<name>/` with a `package.json` named `@byarcadia-app/<name>`, `"type": "module"`,
   `"sideEffects": false`, `"files": ["dist"]` and `"license": "MIT"`. Add `private: true` while its
   release is not decided yet; the release pipeline skips a private Package.
   Add `"imports": { "#src/*": "./src/*" }`, plus `#test/*` when it has a `test/` directory. Code
   reaches a parent directory as `#src/hooks/use-thing.ts`, never as `../`, and every relative or `#`
   specifier carries its extension; lint enforces both.
2. Add a `tsconfig.json` that extends `../../tsconfig.base.json` and includes `src` and `*.config.ts`.
3. Add a `tsdown.config.ts` that spreads `base` from `../../tsdown.base.ts` and sets `entry`.
4. Declare React, React Native and native modules as `peerDependencies`; the build refuses to
   bundle anything from `node_modules`.
5. Run `pnpm build` and commit the `exports` tsdown writes into `package.json`.

## License

MIT
