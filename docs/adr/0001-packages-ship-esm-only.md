---
status: accepted
---

# Packages ship ESM only

Every Package builds to ESM plus `.d.ts`, with no CommonJS output. Consumer Apps are Expo apps on Metro, which resolves a Package's `exports` map by default, and none of them `require` a Package. A second format would double the build and the published surface for no consumer. A consumer that needs CommonJS, such as a non-Expo app, reopens this decision.
