---
status: accepted
---

# Packages ship ESM only

Every Package builds to ESM plus `.d.ts`, with no CommonJS output. Consumer Apps are Expo apps on Metro, which resolves a Package's `exports` map by default, so the app's own code imports a Package and never `require`s it. A second format would double the build and the published surface for no consumer. A consumer that needs CommonJS, such as a non-Expo app, reopens this decision.

## Consequences

- An entry that runs in Node at build time, such as `@byarcadia-app/database/metro`, is ES module only as well. The app's CommonJS `metro.config.js` loads it with `require`, which Node 22.12 and later can do for an ES module.
