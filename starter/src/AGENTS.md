# src

The app's code, in the Layers of [foundation ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md), which lint holds through `oxlint.config.mts`. The record holds the reasons, the `index.ts` rules and the pairs of Modules. `pnpm exec dw-sdlc primitives --paths <file>` names the Primitive of a file and the docs to read before you change it.

## The Layers

A folder of the table that `src/` lacks is created with its first file.

| Layer           | holds                                                                              | imports                                                            |
| --------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `app/`          | Expo Router routes and the root layout                                             | every Layer below                                                  |
| `providers/`    | app-wide React providers; file by file                                             | every Layer below                                                  |
| `modules/<m>/`  | a feature or its product logic, entered through `index.ts`                         | `db`, `shared`, `infra`, `config`, `localization`, a paired Module |
| `db/`           | the database, entered through `index.ts`                                           | `infra`, `config`, `localization`                                  |
| `shared/`       | what two or more Modules use, one folder per topic, no product logic; file by file | `infra`, `config`, `localization`                                  |
| `infra/<name>/` | an SDK or a Package wired for the whole app, entered through `index.ts`            | `config`, `localization`, another folder of `infra/`               |
| `config/`       | the env, read only in `env.ts`, and the app's constants                            | nothing                                                            |
| `localization/` | the i18next instance and the en, de and pl bundles                                 | nothing                                                            |

## Where a new file goes

A file goes where the code that imports it is, never where its name points.

- Code one Module uses stays in that Module.
- A Module may import another, through its `index.ts` and as a pair that `paired` in `oxlint.config.mts` lists. The first such import turns `paired` on.
- Product logic stays in `modules/`, even when every screen reads it. In doubt, the Module.
- A Module with more than one use case has a folder for each, named for its topic and never for a kind of file: `playback/search/`, not `playback/hooks/`. The `byarcadia-app-structure` skill places a file and splits a Module that has grown; `folders.test.ts` holds the folders.
- A file about one topic lies in that topic, also when another topic imports it. The root of a Module holds `index.ts`, the main screen with its parts, and what no single topic owns.
- A route goes in `app/` and renders a screen its Module exports. How a link, another tab or a sheet opens a detail is in the `byarcadia-app-stack-rules` skill; `routes.test.ts` fails on a `dangerouslySingular` that ignores the id.
- An SDK that `owners` in `oxlint.config.mts` names is imported only in the folder that wires it. A new SDK wired for the whole app joins that map.
- A new folder of `modules/`, `infra/` or `shared/` gets its Primitive in `.ai/primitives.json`.
