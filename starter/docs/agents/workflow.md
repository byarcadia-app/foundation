# How we work

Read this before you plan a change that touches the design, the spec or a Package, and when you need to know where a piece of knowledge belongs.

## Design before code

1. The dev approves the message and the voice, `docs/product/message.md`, once, before the first screen (the `byarcadia-app-copy` skill).
2. The dev picks the app's direction, `docs/design/direction.md`, once, before the first Board (the `byarcadia-app-design` skill).
3. A screen is drawn on the Canvas, one Board at a time. The Board draws every Screen State of the screen or marks it "does not apply" (the `byarcadia-app-design` skill).
4. The Board lands in `docs/design/boards/`, and the spec says what the screen does.
5. The code follows once both are in the repository.

A change to how a screen looks changes its Board in the same pull request (`docs/design/README.md`).

## A screen is done where it is tightest

A new or changed screen is done once you have seen it on the smallest iPhone, in the longest language and at the largest text size, all three at once. The rule and what to look for are in "Done where it is tightest" of the `byarcadia-app-design` skill, the commands in `docs/agents/simulator.md`. The pull request lists what you looked at, one row per screenshot.

## Which source wins

1. an ADR in `docs/adr/`;
2. the spec, on **what** the app does;
3. a Board, on **how** it looks: geometry, type, colour and the words on the screen.

A change that contradicts one of them edits it in the same pull request.

## Foundation first

- Reach for a Package before you write code; its skill says how to wire it.
- A copied file of the Starter is this app's own to change. Behaviour the next byArcadia app would write again belongs in a foundation Package or Tool ([foundation ADR 0022](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0022-a-new-app-is-copied-from-the-starter.md)): file it there.

## Changes and tickets

- One change is one branch and one pull request.
- A grilling session leaves terms in `GLOSSARY.md`, decisions in `docs/adr/` and tickets in GitHub Issues, never a plan file under `docs/`.
- A doc describes what the repository holds. What is still to be built is a ticket.

## Where knowledge lives

| question                                      | home                                    |
| --------------------------------------------- | --------------------------------------- |
| what a term means                             | `GLOSSARY.md`                           |
| why a rule, a choice or a constraint holds    | `docs/adr/`                             |
| what a screen does, and its states            | `docs/product/spec/`                    |
| what the app says about itself, and its voice | `docs/product/message.md`               |
| how a screen looks                            | `docs/design/`                          |
| why the app looks as it does                  | `docs/design/direction.md`              |
| how to do a task in the code                  | `docs/agents/`, through the Task Router |
| how a Package is used                         | the Package's skill                     |
| what is still to be built                     | GitHub Issues                           |
