# anti-slop

Contributor notes for `@byarcadia-app/anti-slop`. The [README](README.md) is what npm shows an app;
this file is for a change to the Tool itself.

Foundation lints itself with the plugin's TypeScript source: the root `vite.config.ts` loads
`tools/anti-slop/src/index.ts`, so a rule edit reaches lint with no build.
[ADR 0008](../../docs/adr/0008-anti-slop-ships-as-a-plugin-pinned-to-one-oxlint.md) records why the
Tool ships as a plugin alone, pinned to one oxlint.

## What is ours

- Everything in `src/`.
- In `upstream/`, only `UPSTREAM.md` and `tsconfig.json`. No other file there is edited.
- In the root `vite.config.ts`, the `fmt.ignorePatterns` entry for `tools/anti-slop/upstream`
  and the override that turns off, for that directory only, the rules upstream's code breaks.
  Ignoring the directory in lint instead would drop its type check.
- For the Gate, in `.ai/`: the `comment-budget` roots in `agentic.config.json`, whose exclude
  pathspec leaves `tools/anti-slop/upstream` out, the `disable-directives` `exempt` there, and the
  entry in `file-size-ratchet.baseline.json` that holds the vendored `shared/dictionary-types.ts`
  at its upstream length.

## Rule policy

- A rule ships when it is generic TypeScript or holds for any byArcadia Expo app. A rule that names
  one app's own components, modules, files or setup stays in that app; ADR 0008 names the ones
  Grateful Me keeps. A rule that needs one file of the app takes its path as an option.
- A first-party rule arrives when a real bug or review finding in Foundation or a Consumer App calls
  for it, written test first.
- A ban that oxlint's `no-restricted-imports` or `no-restricted-properties` expresses is a config
  entry with a message, not a rule here ([Bans oxlint covers](README.md#bans-oxlint-covers)).
- A rule Foundation does not run is not registered. Foundation turns each registered rule on at
  `error`; nothing sits at `warn`. A rule with findings goes on in the commit that fixes them, and
  every `oxlint-disable` carries its reason.
- A new upstream rule is measured on Foundation before it is turned on.

## Adding a rule

1. Write the test first, in `src/rules/<rule-name>.test.ts`, with `RuleTester` from
   `oxlint/plugins-dev`. `vitest.setup.ts` wires it to vitest and parses every case as TSX.
2. Write the rule in `src/rules/<rule-name>.ts` with `defineRule` from `@oxlint/plugins`, its export
   typed `Rule`. Helpers shared between rules live in `src/shared/`. A rule that bans one export of
   one module wherever a file reaches it comes from `defineBannedExportRule` in
   `src/shared/banned-export.ts`. A ban that `no-restricted-imports` or `no-restricted-properties`
   expresses is a config entry instead.
   A rule with an option declares its `schema` and `defaultOptions`, and its row in the [Rules table](README.md#rules)
   shows how an app sets it.
3. Register it under `<rule-name>` in `src/index.ts`.
4. Measure it on Foundation. Turn it on as `anti-slop/<rule-name>` at `error` in the root
   `vite.config.ts` with its findings fixed in the same commit, or do not register it.
5. Add a changeset: a new rule is a change a Consumer App can observe.

A guard test fails when a registered rule has no test beside it, and when a vendored rule goes
unregistered without being named as left out. `foundation-lint.test.ts` fails when the root
`vite.config.ts` leaves a registered rule out or below `error`, or when an override other than the
vendored one sets an anti-slop rule. It also runs oxlint on a violating file, which proves the
plugin loads.

## Refreshing upstream

A refresh follows the three-way flow of upstream's `skills/install-anti-slop/references/update.md`:

1. Fetch the new upstream commit into a directory outside this repository, never from a Consumer
   App's copy or from `references/`. The base is the commit `upstream/UPSTREAM.md` records.
2. For each vendored file, merge base → incoming into the local copy, for example with
   `git merge-file`. No vendored file differs from its base, so an incoming change applies as it
   stands. A file upstream renames or deletes needs its registration in `src/index.ts` reviewed.
3. Review each rule upstream adds. Take it only with its test, measure it on Foundation, and record
   the decision in `UPSTREAM.md` and in the [Rules table](README.md#rules).
4. Run `pnpm check`. When Foundation's lint flags new upstream code, add that rule to the vendored
   override in the root `vite.config.ts` instead of editing the file. When a vendored file grows
   past the Gate's file-size limit, its baseline entry is a decision for the owner, not a split.
5. Rewrite `upstream/UPSTREAM.md` for the new commit: date, what was taken, what was left out, the
   divergences, and the upstream issues still open.
