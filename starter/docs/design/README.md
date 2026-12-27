# Design

The design is drawn on the Canvas, a design artifact of claude.ai, one Board per screen. `boards/` holds a copy of its Boards, so an agent reads the design from files. Read this before you read, import or publish a Board.

**Canvas:** none yet. Write its link and slug here when it is made.

| file           | holds                                                              |
| -------------- | ------------------------------------------------------------------ |
| `direction.md` | why the app looks as it does: its direction, and the rejected ones |
| `rules.md`     | the app's exceptions to the design rules every app shares          |
| `boards/`      | the copy of the Canvas's Boards                                    |

## The copy

- `boards/` is a byte-identical copy of the Canvas's own files: `project/canvas.json` and every `project/**/*.dc.html`, with the path below `project/` kept.
- The formatter skips `boards/`. A Board is never formatted or edited by hand.
- Where the Canvas and a copy differ, the Canvas wins: import it.

## Import

1. List the Canvas's files with their `sha256`.
2. Save each file of the Canvas to its place under `boards/`.
3. Compare `shasum -a 256` of every file under `boards/` with the list.

An import is done when the two are equal; report a file that differs.

## Publish

A change that makes a screen look different from its Board, or draws a state no Board draws, edits that Board on the Canvas and imports it in the same pull request.

## Boards

| Board | decides |
| ----- | ------- |
