---
name: byarcadia-app-structure
description: "Where code goes in a byArcadia app's `src/`, and how to split what has grown. Use when adding a feature, a Module or a file to `src/`; when a review asks whether files lie in the right folder; when a Module, `shared/` or `infra/` holds more than one use case or looks unordered; or when `folders.test.ts` or a `no-restricted-imports` rule of the Layers fails."
---

# The structure of `src/`

`src/AGENTS.md` of the app maps the Layers, and
[foundation ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)
holds the reasons. This skill covers the inside of a folder. An app that keeps a layout of its own,
as its docs say, stays with it.

## Place a file

1. **The Module.** Code goes where the code that imports it is, except:
   - A rule of the product, such as which title a Recording with no name gets, goes to the Module
     whose subject is its term in `GLOSSARY.md`, even when another Module needs it first. When several
     need it and no Module has that subject, it is a small Module of its own.
   - What two or more Modules use goes to `shared/`, in a topic folder such as `sheet/` or `time/`. It
     may show a term of the product, and it decides nothing about it.
2. **The topic.** A topic is one use case of the Module: what the person does or sees, such as
   `search/`, `sound/` or `share/`. Name it with a word of `GLOSSARY.md`, in the meaning it
   has there, or the function's own word.
   - A Module with one use case is flat.
   - A Module with a second use case has a folder for each from the start, however few files.
   - Components, hooks and helpers of one topic lie together, each test beside its subject.
3. **The root of the Module** holds `index.ts`, the main screen with its own parts, and what topics
   share, with each other or with the main screen, and none of them owns. A file about one topic lies
   in that topic, also when another imports it.

```
modules/playback/
  index.ts             the one entry
  playback-screen.tsx  the main screen
  timeline.ts          used by text/ and sound/, about neither
  text/
  search/
  sound/
    play-span.ts       about sound, used by text/ too
```

Folders go one level deep. A topic that wants folders of its own is a Module. A folder of `infra/` is
laid out as a Module is.

## Import

| what                        | by                                                                        |
| --------------------------- | ------------------------------------------------------------------------- |
| a file of the same Module   | a relative path: `../timeline`, `../sound/play-span`                      |
| another Module, or `infra/` | its `index.ts`, its one interface: `@/modules/playback`                   |
| `shared/`                   | the file: `@/shared/time/use-now`, since a topic folder has no `index.ts` |

- Two topics that import each other are one topic, or share a file that belongs at the root.
- The first import between two Modules turns on `paired` in the lint config, and from then on each
  pair is listed there.
- Imports between topics need `@byarcadia-app/oxlint-config` 0.10.0 or later: an earlier one refuses
  `../`.

## Split what has grown

1. **Measure.** List the imports between the folder's files and the importers of each name of its
   `index.ts`. File names suggest topics; the imports decide.
2. **Move out what belongs elsewhere, first**, by "Place a file". Signs: a pair of Modules that rests
   on one function, or a group of files that nothing else in the Module imports. Folders drawn before
   this step sort files that are about to leave.
3. **Test each new Module by deletion**, as `codebase-design` puts it: if its callers would each have
   to write its rule again, it stands; if it only passes calls on, leave the code where it is.
4. **Draw the topics** from what is left, with every file in one topic or at the root.
5. **Move with `git mv`**, one Module a pull request. A new Module gets its Primitive and its pairs.
   Fix the paths that docs, `.ai/primitives.json` and the lint config cite: `git grep` each moved
   name.
6. **Lower `crowded`** in `folders.test.ts`, or take the folder off the list.

Done when `pnpm check` is green, the interface has no name without an importer outside, and each pair
in the lint config is still used.

## What holds it

`layerOverrides` of `@byarcadia-app/oxlint-config` holds the imports, and its `folderProblems`, which
`folders.test.ts` runs, the folders. Each message says what to do.

- More than 15 files beside each other, tests aside, fail too. The 15 are a backstop: a second use
  case asks for folders long before.
- An app that adopts the test late lists its full folders in `crowded` and splits them one by one.

Whether a file sits in the right topic, no tool can say: in a review, hold each new file to "Place a
file".
