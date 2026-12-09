---
status: superseded by ADR-0013
---

# Apps reuse code through Packages, not a copied starter

byArcadia's next apps build on Packages from this repository; none starts as a copy of Grateful Me or of a slimmed-down starter. Grateful Me is the Source App, and the only one: older byArcadia apps run an older stack, so they name areas worth extracting, never code to copy. The cross-cutting layers its production build runs, such as error reporting, analytics, i18n, storage and reminders, are extracted into a family of Packages, one per area, each versioned on its own and named after what it does, not after the vendor it builds on: `payments`, not `revenuecat`.

A layer qualifies when it runs in Grateful Me's production build, carries behaviour of its own that each app would otherwise write again, everything specific to Grateful Me (copy, i18n keys, storage keys, routes, brand) becomes a parameter or a type parameter, and a test drives it through its public API. A wrapper that only forwards calls to a vendor SDK stays out: the app calls the SDK itself. Feature modules, screens, onboarding flows and the brand stay in the app, and HeroUI Native stays the UI kit.

## Considered options

- **A starter copied per app.** Numberwise's plan slims Grateful Me once and copies the result for each later app. It costs nothing up front, and every fix to a copied layer has to be carried into each copy by hand.
- **A Package for every area, however thin.** Every layer has one home, and a Package that only forwards to its SDK costs a README, a skill, an API report and a release for code an app writes in a few lines.
- **One Package with a subpath per area.** One version and one install, but a breaking change in one area bumps every app, and a missing optional peer surfaces only when Metro bundles.
- **Grateful Me as the first Consumer App.** Switching it to each Package would prove the API in a real app and remove its copy, at the cost of migration work in a shipped app that gains no feature from it.

## Consequences

- `payments` covers the whole purchase flow an app runs: entitlements, offerings, purchase, restore and the paywall. It is held to that flow, not to the part of it Grateful Me calls.
- Grateful Me keeps its copies, so a Package and its source diverge from the extraction on. Each Package's README names the Grateful Me commit it was extracted from.
- Until a Consumer App installs one, no app runs a Package under Metro and Hermes. Tests run on Node against fakes at the native boundary; a bundle check over the packed Packages comes before the first Consumer App.
- A Package may depend on another Package. Code several Packages share is a Package of its own that they depend on, never a copy bundled into each: the build bundles nothing from `node_modules` (`pack.base.ts`).
- Consumer Apps exclude `@byarcadia-app/*` from their release-age gate: a fix to one Package releases its dependents too, and the same owner publishes them all.
