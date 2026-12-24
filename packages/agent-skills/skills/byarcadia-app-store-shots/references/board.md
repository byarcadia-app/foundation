# The store Board and its export

`bascripts store shots-export` renders every image from one Board of the app's Canvas,
`docs/design/boards/store/Shots.dc.html`. The README of `@byarcadia-app/scripts`
(`node_modules/@byarcadia-app/scripts/README.md`) documents the `store` commands and their scripts
for `package.json`; add the `store:shots` and `store:shots-sync` scripts when the app lacks them.

## The Board

The Board lives on the Canvas. Change it there and import it, by the app's `docs/design/README.md`.

- An image is one element with `data-shot`, which names its PNG: `<locale>/<NN>-<slug>`,
  `<locale>/duo/<NN>-<slug>` or `<locale>/universal`. `NN` is the place in the store, from `01`; the
  slug is lower case with hyphens.
- The element is drawn at the exact size in points, and clips what runs over its edge:

  | image                 | points      | exported at |
  | --------------------- | ----------- | ----------- |
  | 6.9" screenshot       | 440 × 956   | 3x          |
  | iPhone Duo, landscape | 951 × 669   | 3x          |
  | iPhone Duo, portrait  | 669 × 951   | 3x          |
  | universal asset       | 2622 × 1475 | 2x          |

- Every Locale of `store/listing/listing.json` holds the same `data-shot` names, and no other Locale
  stands on the Board. So a new frame, or an iPhone Duo set, comes in every Locale at once.
- One drawing serves all Locales, with the words of each in a table of the Board's script. A
  headline then changes in one place.
- The Board's script names its width, `data-props='{"$preview":{"width":…,"height":…}}'`.
- Everything has an opaque ground: App Store Connect takes no transparency.
- Notes and guides, such as the safe area and the two crops of the universal asset, stand outside
  the `data-shot` element.
- System fonts need no network. A Google Font must load every face it declares.

Each app screen on the Board is held against the running app: open it on the simulator
(`docs/agents/simulator.md`) and compare it with a screenshot, so the Board shows no screen the app
has left behind.

## The export

It needs macOS, and Chromium once: `pnpm dlx playwright@1.65.1 install chromium-headless-shell`, at
the version the `store:shots` script names.

It reads the Canvas's runtime from `.cache/canvas/`, which git ignores: add `.cache/` to `.gitignore`
when it is not there. Fill it with the tools that read an artifact's files, and again after each
change of the Board:

1. `list_files` on the Canvas: save its reply as `.cache/canvas/files.json`.
2. `read_file` of `artifact-type/dc-runtime.js`: save it, byte for byte, as
   `.cache/canvas/artifact-type/dc-runtime.js`.

Then run `pnpm store:shots`. A refusal writes nothing and names its cause: a cache that is missing
or old, a Board that is not the Canvas's, a Locale or a name that differs, an image at another size,
a font that did not load. Mend the cause and run it again.
