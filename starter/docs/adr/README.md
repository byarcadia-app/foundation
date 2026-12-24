# Decisions

One file per decision, `NNNN-slug.md`, numbered from 0001 with no gap, with a title and a `status` in its frontmatter. A record is offered when the decision is hard to reverse, surprising without its context and the result of a real trade-off. Each one gets a row here. A merged record keeps its number.

| ADR | decision |
| --- | -------- |

## The stack's decisions

This folder holds the app's own decisions. A decision every byArcadia app shares is a foundation record: cite it as "foundation ADR n" with its link, never copy it.

| foundation ADR                                                                                                                | decision                                      |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| [0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)            | `src/` holds the Layers, and lint holds them  |
| [0017](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0017-drizzle-kit-owns-the-migrations.md)                | drizzle-kit owns the migrations of `src/db/`  |
| [0018](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0018-an-app-keeps-its-stored-values-in-one-registry.md) | one registry holds every stored value         |
| [0021](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0021-screen-layout-draws-no-root-view.md)               | a `Stack` draws the background of its screens |
