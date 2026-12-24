# Domain Docs

How the engineering skills read this repository's domain documentation. It is single-context: one `GLOSSARY.md` and one `docs/adr/` at the root.

## Before exploring, read these

- **`GLOSSARY.md`**: the terms of the app.
- **`docs/adr/README.md`**: the decisions, one row each. Read the records that touch the area you work in.

## Use the glossary's vocabulary

Name a domain concept, in an issue title, a proposal, a hypothesis or a test name, by its term in `GLOSSARY.md`, never by a synonym under its `_Avoid_` line.

A concept the glossary lacks is either a word the app does not use, so reconsider it, or a real gap: note it for `/domain-modeling`.

## Flag ADR conflicts

Output that contradicts a decision record says so instead of overriding it silently:

> _Contradicts ADR <n>, but worth reopening because…_
