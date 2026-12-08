---
status: accepted
---

# Consumer Apps lay out `src/` in Layers

A Consumer App keeps its code under `src/` in eight Layers, and every Package README and agent skill shows its examples in them, so the next app and its agent put a file in the right place from the start:

```
src/
  app/           Expo Router routes
  providers/     app-wide React providers (UiProvider, QueryClientProvider)
  modules/       features and product logic, one folder each, entered through its index.ts
  db/            the database layer (schema, migrations, queries, hooks, client, gate)
  shared/        components/ hooks/ utils/ used by two or more modules, no product logic
  infra/         one folder per SDK or Package wired for the whole app, entered through its index.ts
  localization/  index.ts, i18n.ts, types.ts, <language>/<namespace>.json
  config/        env and app constants
```

A Layer imports only from the Layers below it: `app` > `providers` > `modules` > `shared` > `infra` > `config`, `localization`. `localization` and `config` import nothing from the Layers above them, and `infra` never imports `modules`. `db` sits under `modules` and imports `infra`, `config` and `localization`; the one import that goes up is the product logic a query needs from a module, such as a type or a rule the module owns. `shared` and `db` import nothing from each other.

Code goes where the code that imports it is, never where its file name points:

- Code one module uses stays in that module.
- Code that wires an SDK or a Package for the whole app goes in `infra/<name>/`, such as `infra/storage/` or `infra/error-reporting/`. The Sentry init is a file of its own there, `infra/error-reporting/sentry.ts`, which the root layout imports first.
- `infra/<name>/` creates an SDK's client, and `providers/` wraps the app with it only when React needs that client, such as `QueryClientProvider`. Sentry and PostHog need no wrapper with Foundation's Packages: the READMEs of `@byarcadia-app/error-reporting` and `@byarcadia-app/analytics` say why.
- Code that wires a Package for one feature and holds that feature's logic goes in that feature's module, such as the reminders in `modules/reminders/`.
- UI, a hook or a helper that two or more modules use and that holds no product logic goes in `shared/`.
- Product logic stays in `modules/` even when every screen uses it. In doubt, the module.

A Layer that others import is entered through an `index.ts` when it has something to hide, and file by file when it has nothing:

- Each folder of `modules/` and `infra/` is entered through its own `index.ts`, such as `@/modules/reminders` or `@/infra/storage`.
- `db/`, `config/` and `localization/` are each entered through one `index.ts`, such as `@/db`, `@/config` or `@/localization`. A test may read a translation bundle of `localization/` directly.
- `shared/` and `providers/` have no `index.ts` and are imported file by file, such as `@/shared/hooks/use-now`. Their files are independent and all public, so an `index.ts` would hide nothing and would load every file for one import.
- An `index.ts` another Layer enters through names each export, never `export *`, so the file itself lists what the Layer offers.

The app keeps one agent doc for these rules, `src/AGENTS.md`, with `src/CLAUDE.md` a symlink to it. It says what each Layer holds, where a new file goes and which doc to read: this record, a Package's README or its agent skill. A module gets an `AGENTS.md` of its own only for a trap its code cannot show.

An app that already has a layout of its own keeps it. Grateful Me, the Source App, does not move to these Layers: its files stay where they are, and each Package README's `## Source` section names them there.

## Considered options

- **A flat `src/utils/` and `src/components/`**, as the Package examples showed. Each new file has an obvious home, and the folder grows without a boundary: a storage instance, a reminder schedule and a crash screen sit side by side, and nothing says which may import which.
- **Everything in `src/modules/`**, the SDK wiring a module of its own. One rule, but storage, analytics and error reporting are what every feature imports, so every module would import from several others, and the direction between them would be gone.
- **Feature-Sliced Design's full Layer set**, with `processes`, `pages`, `widgets`, `features`, `entities` and `shared`. It holds the direction this record wants, with more Layers than an app of this size has code for, and Expo Router already owns the pages as `app/`.
- **An `index.ts` in every Layer**, `shared/` and `providers/` included. Every import would read the same, and an `index.ts` of `shared/` would hide nothing, since each of its files is public, while one import of it would load every hook, helper and component.
- **An `AGENTS.md` in every Layer and module**. Each folder explains itself, and the files repeat what the code and this record already say, so an agent reads more and the copies drift apart.
- **A starter each app copies**, with the folders in place. ADR 0006 rules it out: a fix to a copied file has to reach each copy by hand.

## Consequences

- A Package README names each example's file by its path in these Layers, such as `// src/infra/storage/index.ts`, and imports through the `@/` alias of `src/`: `@/infra/storage`, `@/modules/reminders`, `@/localization`. Within one module or one `infra/` folder, a file imports its neighbour by a relative path. Its `## Source` section keeps the paths of Grateful Me.
- Each agent skill points at this record before its setup steps: its paths follow these Layers, an app with a layout of its own keeps it, and the skill never moves a file the app has. A step that tells the agent to read what the app has may name both `src/app/_layout.tsx` and `app/_layout.tsx`.
- No lint preset holds the direction yet. It comes to Foundation, as a rule of `oxlint-config` or `anti-slop`, when a second Consumer App needs it.
