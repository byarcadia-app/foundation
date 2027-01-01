---
status: accepted
---

# Daylight Arc is the Source App, and installs what is extracted from it

byArcadia's next apps build on Packages and Tools from this repository; none starts as a copy of another app, and a new one is copied from the Starter ([ADR 0022](0022-a-new-app-is-copied-from-the-starter.md)). Daylight Arc is the Source App, and the only one: it runs the stack Foundation serves, Expo with HeroUI Native and the Layers of ADR 0012, and it installs the units. Grateful Me runs neither and keeps its own copies.

A unit is extracted from what Daylight Arc runs in its production build, or in how it is set up, built, linted, tested and released, when it carries behaviour of its own that the next app on the same stack would otherwise write again. Everything specific to Daylight Arc (copy, keys, routes, brand, its server list, its store data) becomes a parameter or data the app keeps, and a test drives the unit through its public API. No second app is needed: Daylight Arc is the first Consumer App of what it gives. Once the unit is released, Daylight Arc removes its own copy and installs it. A wrapper that only forwards calls to a vendor SDK or CLI stays out, and so do feature modules, screens, onboarding flows and the brand. A component goes into `ui` when it renders no route and imports no router of the app, with its copy and its addresses through props; the screen that composes such components, such as Settings or About, stays in the app.

A Consumer App uses a Package wherever one fits, and a gap or a bug in a Package is fixed here. Code that no Package covers, and that carries behaviour the next app would write again, grows in the app as a Package candidate: a module of `src/modules/<name>/` built the way a Package is. It is entered only through its `index.ts`, imports nothing of the app (`@/…`) and takes what it needs through `create<Name>(options)`, holds no strings, colours or brand of the app, and has its own tests. An override of the app's oxlint config, after the Layers, bars `@/…` and `../…` in each Package candidate it lists. It moves here once its behaviour sits behind its options and its tests. Code that serves one use of one app stays a plain module.

Each area is a Package of its own, versioned on its own and named after what it does, not after its vendor: `payments`, not `revenuecat`. A unit goes into a Package or Tool that already exists before it gets a new one.

What reaches the app as code ships through npm: an export, a lint rule or a bin. A config shared as a preset ships only when the app takes it in one import. A config whose preset costs more than the settings it holds, such as the supply-chain block of `pnpm-workspace.yaml`, `tsconfig.json` or `.oxfmtrc.json`, stays written in each app, and a new one takes it from the Starter.

## Considered options

- **Grateful Me as the Source App.** It wrote the first Packages, and it does not install them: no app ran them under Metro and Hermes, and every Package drifted from its source from the extraction on.
- **Build a unit here first.** Every change to it waits for a release, and its interface is fixed before an app has used it.
- **Build it as a plain module and extract it later.** The move then has to untangle its imports from the app, which the Package candidate's rules avoid.
- **Extract when a second app needs it.** It holds code in one app until a second exists, so the next app starts from copies.
- **A preset for every config.** The Tools deleted in #267 show the cost: delegating five pnpm settings took more YAML than writing them.
- **The setup of the agent and the machine in `dw-sdlc`.** `dw-sdlc` keeps the Gate and the way of working; what the Expo stack needs, such as the `expo` MCP server or the stack skills, comes from Foundation, so nothing has two homes.

## Consequences

- `payments` covers the whole purchase flow an app runs: entitlements, offerings, purchase, restore and the paywall.
- Each extraction pairs a pull request here with one in Daylight Arc that installs the release and deletes its copy.
- A Package's README names the commit of the app it was extracted from.
- `backup` is extracted from another Consumer App, which ran it on iPhones (ADR 0026).
- No cast, wrapper or copy of a Package's code in an app stands in for a fix here. To the rest of the app, a Package candidate is an ordinary module.
- Consumer Apps exclude `@byarcadia-app/*` from their release-age gate: a fix to one unit releases its dependents too, and the same owner publishes them all.
- A Package may depend on another Package. Code several Packages share is a Package of its own, never a copy bundled into each: the build bundles nothing from `node_modules` (`pack.base.ts`).
