# @byarcadia-app/foundation

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues of `byarcadia-app/foundation`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles use their default label names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, shared by all packages. See `docs/agents/domain.md`.

## Commands

`pnpm check` is the quality gate CI runs; CI also fails when the build changes a tracked file. The other commands and the steps to add a Package are in `README.md`.

- Every export carries an explicit type: declarations come from Oxc through `isolatedDeclarations`.
- `pnpm build` rewrites each Package's `exports`; commit the result, or CI fails on the diff.
- Dependencies are pinned exactly and must be at least 7 days old (`pnpm-workspace.yaml`). Never lower the gate or add an exclusion without asking.
