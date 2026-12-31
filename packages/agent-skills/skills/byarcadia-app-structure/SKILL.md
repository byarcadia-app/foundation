---
name: byarcadia-app-structure
description: "Where code goes in a byArcadia app's `src/`, and how to split what has grown. Use when adding a feature, a Module or a file to `src/`; when a Module, `shared/` or `infra/` holds files of more than one use case; when `folderProblems` or a `no-restricted-imports` rule of the Layers fails; or when the dev finds a folder unordered."
---

# The structure of `src/`

`src/AGENTS.md` of the app maps the Layers, and
[foundation ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)
holds the reasons. This skill covers the inside of a folder. An app that keeps a layout of its own,
as its docs say, stays with it.

## Place a file

1. **The Module.** Code goes where the code that imports it is. A rule of the product goes to the
   Module that owns its term in `GLOSSARY.md`, even when another Module needs it first.
2. **The topic.** A topic is one use case of the Module: what the person does or sees, such as
   `search/`, `sound/` or `share/`. Name it with a word of `GLOSSARY.md` or the function's own word.
   - A Module with one use case is flat.
   - A Module with a second use case has a folder for each from the start, however few files.
   - Components, hooks and helpers of one topic lie together, each test beside its subject.
3. **The root of the Module** holds `index.ts`, the main screen with its own parts, and a file that
   two or more topics use. A file one topic uses lies in that topic.

```
modules/playback/
  index.ts             the one entry
  playback-screen.tsx  the main screen
  timeline.ts          used by text/ and sound/
  text/
  search/
  sound/
```

Folders go one level deep. A topic that wants folders of its own is a Module.

## Import

- Topics of one Module import each other's files: `../sound/play-span`. A relative path stays inside
  the Module; everything else is `@/`.
- `index.ts` at the root is the Module's one interface. A topic folder has none.
- Two topics that import each other are one topic, or share a file that belongs at the root.

## `shared/`

Every file lies in a topic folder, such as `sheet/` or `time/`. `shared/` may show a term of the
product, as a row that draws a Gap does. It decides nothing about the product: a rule, such as which
title a Recording with no name gets, lives in a Module, a small one of its own when several need it.

## Split what has grown

The split changes no behaviour, so the tests that pass before it pass after it.

1. **Measure.** List the imports between the folder's files and the importers of each name of its
   `index.ts`. File names suggest topics; the imports decide.
2. **Move out what belongs elsewhere, first.** Signs: a pair of Modules that rests on one function, a
   name only one other Module imports, a file that imports nothing of its own Module. Folders drawn
   before this step sort files that are about to leave.
3. **Test each new Module by deletion**, as `codebase-design` puts it: if its callers would each have
   to write its rule again, it stands; if it only passes calls on, leave the code where it is.
4. **Draw the topics** from what is left, with every file in one topic or at the root.
5. **Move with `git mv`**, one Module a pull request, and fix the paths that docs,
   `.ai/primitives.json` and the lint config cite: `git grep` each moved name.
6. **Lower `crowded`** in the test of `folderProblems`, or take the folder off the list.

Done when `pnpm check` is green, the interface has no name without an importer outside, and each pair
in the lint config is still used.

## What holds it

- `layerOverrides` of `@byarcadia-app/oxlint-config/layers` refuses a relative import that leaves the
  Module.
- `folderProblems` of `@byarcadia-app/oxlint-config/testing`, run as a test of the app, refuses a
  folder named for a kind of file (`hooks/`, `utils/`), a folder inside a topic, an `index.ts` in a
  topic, a loose file in `shared/`, and more than 15 files beside each other. The 15 are a backstop:
  a second use case asks for folders long before.
- An app that adopts the test late lists its full folders in `crowded` and splits them one by one.

Whether a file sits in the right topic, no tool can say: that is this skill's part in a review.
