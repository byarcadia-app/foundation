# Spec

What the app does, one file per screen. Read it before you add or change a screen.

The lowest iOS the app runs on is `ios.deploymentTarget` of `app.config.ts`.

## A screen's file

`docs/product/spec/<screen>.md` holds:

- **what a person does here**, in a few sentences;
- **the Board** that draws it, by its file in `docs/design/boards/`;
- **its Screen States**: each one of the closed list of `byarcadia-app-design`, with when it shows, or "does not apply";
- **its behaviour**: what a Board cannot draw, such as what is kept, sorted or limited.

A screen with a Screen State still undecided is not ready to build.

## Screens

No screen is specified: the app's one screen is empty. A new screen's file gets its row here.

| screen | file | Board |
| ------ | ---- | ----- |
