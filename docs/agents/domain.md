# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`** at the repo root if it exists: it points at one `GLOSSARY.md` per context. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in. In multi-context repos, also check `packages/<context>/docs/adr/` for context-scoped decisions.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

Single-context repo (most repos):

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── packages/
```

Multi-context repo (presence of `GLOSSARY-MAP.md` at the root):

```
/
├── GLOSSARY-MAP.md
├── docs/adr/                          ← system-wide decisions
└── packages/
    ├── ui/
    │   ├── GLOSSARY.md
    │   └── docs/adr/                  ← context-specific decisions
    └── utils/
        ├── GLOSSARY.md
        └── docs/adr/
```

## ADR status

Each ADR opens with frontmatter that holds its `status`: `proposed`, `accepted`, `active`, `deprecated` or `superseded`, nothing else. A superseded record names its successor in its body, not in the status; this repository's rule holds over the `superseded by ADR-NNNN` form in the vendored `ADR-FORMAT.md`. The Gate's `decision-records` Check fails a record without one, and a gap in the numbering.

## ADR consequences

Each bullet of an ADR's `## Consequences` is about one Package, or shared by all of them. A bullet about one Package opens with its name in backticks, such as `` `reminders` ``, and holds all that the decision means for it, so it reads alone. A shared bullet opens with anything else. A Package that opens a sentence, or a clause after a semicolon, is its subject, and so is each Package a comma, `and` or `or` joins to it there; one named anywhere else is a mention. A bullet in which a sentence opens with a Package other than the one the bullet opens with breaks the rule, and so does a shared bullet in which a sentence opens with any Package. Review holds each bullet to it.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (the Consumer App owns every vendor SDK), but worth reopening because…_
