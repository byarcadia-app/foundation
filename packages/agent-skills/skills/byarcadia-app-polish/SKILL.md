---
name: byarcadia-app-polish
description: "Check a byArcadia app's screens before a build. Use to polish the whole app, to see how it holds on iPhone Duo, a small phone, large text or dark mode, to check the moves between screens after a change to the routes, or to record or run a replay of a path. Use it too when the dev asks whether the app is ready for a store build or what broke between merges, and after a larger bump of @byarcadia-app/ui or Expo. Whether the release is ready is byarcadia-app-release, and a list of remarks the dev already has is byarcadia-app-feedback."
---

# One pass before a store build

The pass opens every screen under the conditions that break one, and answers with one list. It fixes
the small defects and leaves the rest to the dev, so it stays a pass and does not turn into a redesign.

A defect is something a person would meet: content cut off or unreadable, an action out of reach, a
wrong or missing state, a crash, a rule of `byarcadia-app-design` the app breaks without an exception.
A look you would have drawn otherwise is not one.

The pass answers for the build. What the release still needs beside it is `byarcadia-app-release`,
which calls this skill.

The app's `AGENTS.md` routes to its spec, its Boards, its design rules and its simulator doc. Read
the simulator doc first: every command below goes through `pnpm exec bascripts simulator`, written
here as `sim`.

Where to start:

- **The whole app**, before a store build or after a run of merges: step 1, then every step in order.
- **The replays alone**, to record or run them, or after a larger bump of `@byarcadia-app/ui` or Expo:
  step 2 for the smallest iPhone, then step 3. Answer with each path and its result, and a row of
  step 7 for one that broke.
- **The moves alone**, after a change to the routes, and beside the replays after a larger bump of Expo:
  step 1, step 2 for the smallest iPhone, then step 5. Answer with the list of step 7.
- **One condition alone**, such as iPhone Duo, a small phone, large text, dark mode, a language or the
  Screen States: step 1, step 2 for the simulator the condition needs, then step 4. iPhone Duo is
  runs 4 and 5. Any other condition replaces the five runs with one on the smallest iPhone, with that
  setting changed and the rest at the defaults. Answer with the list of step 7.

A part needs each step's "done" only for what it takes. It ends with its answer, which names what was
looked at. Until the dev picks the rows to fix, nothing in the app changes but its replays and the
`testID`s they need.

## 1. Map the app

List every screen, sheets included, from the routes in `src/app/`, with:

- how to reach it;
- the Screen States it can show, from its Board, or from the spec and the code where no Board draws
  it. The states no one decided on are one row of the answer together, not one each;
- the values it shows that come from the person or a server, for the worst data of step 4.

Add what stands in no route file: the crash screen, and the gate that opens the database.

The step is done when every route file is in the list or is a layout.

## 2. Prepare

- **Simulators.** Two for the whole pass: the smallest iPhone that runs an installed runtime and the
  app's lowest iOS version, `ios.deploymentTarget` of `app.config.ts`, such as `iPhone SE (3rd generation)`, and `iPhone Duo`. Make each the way
  the simulator doc says, with these differences:
  - Name no runtime for the Duo: it has one of its own. Record a udid only once you have read it,
    since a failed `create` prints its error in the udid's place.
  - With two in the list, each command takes `--udid <udid>`, and those for the Duo `--session duo`.
  - One build serves both: `xcrun simctl install <udid> <the .app>`.
- **The development client.** Hide its Tools button, and answer the first launch when it waits behind
  "Open in …?", both by [`references/simulator.md`](references/simulator.md).
- **A folder for the screenshots**, outside the repository.

The step is done when the current build opens on both simulators with no Tools button on it.

## 3. Replay the critical paths

A replay runs a recorded path again in seconds and with no model, so a crash on a main path shows
before you spend the pass on looks. Read [`references/replays.md`](references/replays.md) and run the
app's replays, or record them when it has none. A path that breaks is the first defect of the list.

The step is done when each critical path has passed, or is a row of the answer.

## 4. Look

Prepare what the screens show, after the replays, which wipe the app:

- **The worst realistic data.** Take the values from `CATALOG.md` of the `break-ui` skill, by
  `byarcadia-app-stack-rules`: a long name and a one-letter one, a missing optional field, a large
  number. About 25 rows that mix them serve the five runs. Zero, one and a thousand items get one look
  each in run 1, since a list of a thousand can be too long for `sim` to read the screen. Enter the
  data through the app, or in its database with the app closed: `Documents/SQLite/` under
  `xcrun simctl get_app_container <udid> <bundle id> data`, which is there after the first launch.
- **The longest language.** Compare the bundles key by key and take the language that is longest on
  the most keys. Note each button, tab and row label another language makes longer still, and look at
  those screens in that language in run 2.

Then five runs, each through every screen of the map. One run holds several conditions, since a wrong
colour and a cut text do not hide each other:

| run | simulator     | set with `sim settings`                                                             |
| --- | ------------- | ----------------------------------------------------------------------------------- |
| 1   | smallest      | `locale <the source language>`, `appearance light`, `text-size large`, the defaults |
| 2   | smallest      | `locale <the longest>`, `appearance dark`                                           |
| 3   | smallest      | `locale <the longest>`, `text-size accessibility-extra-extra-extra-large`           |
| 4   | Duo, `closed` | the defaults                                                                        |
| 5   | Duo, `open`   | the defaults                                                                        |

Relaunch the app after a change of language or text size, and put the defaults back after run 3: the
simulator keeps them.

On each screen take a screenshot, scroll to its end and take another. Open every picture: a snapshot
lists a text that is cut off, or black on black, as if it were fine.

A screen whose button is out of reach is that button's defect. Go on to the screen by its link.
[Open, scroll and look close](references/simulator.md#open-scroll-and-look-close) holds the commands, and
what to try before you call a screen that does not scroll a defect.

**The Screen States** are looked at in run 1, each one the map lists. Reach a state as a person would
where that works: no data, a search with no match, a permission denied. For one that does not, such as
failed, loading, offline or a crash, force it by an edit where the data enters, and undo the edit once
you have the screenshot. [Screen States](references/simulator.md#screen-states) says which simulator
settings do not reach a state.

**iPhone Duo**, folded with `sim fold closed` and open with `sim fold open`, is asked four things and
no more. Read [its traps](references/simulator.md#iphone-duo) before the first fold:

1. nothing lies under the clock or in the 84 pt column at the side, which both poses have;
2. every text is readable;
3. every sheet closes, by its button and by a swipe down from its top edge;
4. every action is reachable.

An app that answers yes four times is done there. A layout of two panes, or one that uses the open
screen better, is no defect.

The step is done when every screen has its screenshots from all five runs and every state of the map
has one, or stands in the answer as not looked at, with the reason.

## 5. Move between the screens

On the smallest iPhone at the defaults.

**A toast over a button**, in the development build. Raise a toast on each kind of screen that ends in
a button: a footer, a screen that does not scroll, one that scrolls but fits, a button pinned outside
the footer, a sheet fitted to its content. Use an action of the app, or an edit you undo where none
raises one there. In a screenshot with the toast up, the whole button is in view without a scroll.

**The ways in**, in a Release build, which a link opens as it opens the store build:
[Links](references/simulator.md#links) holds the commands. Open each route that has an id in its path,
with two saved items, A and B:

1. a link to A with the app closed;
2. a link to A from another tab, then a link to B over it;
3. from another tab, while the search or A is open in the stack: a link to B, then each move of the
   app's own that leads there, such as to the item just saved;
4. a link to B over an open sheet.

After each, the screen shows the item you asked for, and still does once you have gone to another tab
and come back: an old item can return only then. "<" leads to the list, or where the spec says. Any
other route gets one link with the app closed and one with it open, and "<" after each. What breaks is
most often the detail rule of `byarcadia-app-stack-rules`.

The step is done when every route has passed its ways in and each kind of screen has its screenshot,
or is a row of the answer, and the development build is back on the simulator.

## 6. The words

Call the Skill tool for `byarcadia-app-copy` on the app's surface. Its rows, for the product and for
each language, come back to you and join the one list: each keeps its own number, such as `p-2` or
`de-3`, its text and reason are the defect, its proposal stays, and the screenshot is the one of a
run that shows the text. Where a text is cut off, its row and the row of the screen name each other:
a shorter text does not mend a button that cuts, nor the other way round.

In the other languages, a text with a `p-` row gets its review once the dev has decided on that row,
when `byarcadia-app-copy` applies it: name those texts under the list.

The step is done when every row for the product and for every language is in the list.

## 7. The answer

One list, the worst first:

| #   | screen and condition | defect | screenshot | size | proposal |
| --- | -------------------- | ------ | ---------- | ---- | -------- |

- One cause is one row, which names every screen and run it shows in.
- The defect says what the person sees. The proposal says what to change, with the file and line.
- The screenshot is the path of a file you opened and that shows the defect. A broken replay gives
  the screenshot of the step it stopped at.
- A row of the copy review is medium: its words are the dev's to agree to.
- The size decides what happens next:

| size   | when                                                                         | then                 |
| ------ | ---------------------------------------------------------------------------- | -------------------- |
| small  | a local change with one right answer, and only the broken place looks new    | you fix it           |
| medium | it is clear what to do, and it takes a ticket: several files, or a Board too | it waits for the dev |
| large  | it needs a decision first, such as a state no one drew                       | it waits for the dev |

A change against the Board, the spec or a decision is never small, and neither is one that moves
something on the phones where nothing was wrong, or that needs a copy row the dev has not agreed to.
A cause inside an `@byarcadia-app/*` Package is not small either: it goes to Foundation the way the app's
`AGENTS.md` says, and the row says so.

Show the list before you fix anything. Below it stand the replays with their results, and what was not
looked at.

The step is done when every defect you saw has its row, with all six columns filled.

## 8. Fix the small ones

Fix each small row, then take its screenshot again under the condition that broke it, and once at the
defaults. A fix that turns out to touch more than its row said is not small: put it back, and change
the size. Commit them the way the app's workflow doc says, and mark each row fixed, with the new
screenshot. Then run the replays again.

Then ask the dev, in one message, which medium and large rows become tickets, and which copy rows to
apply, through `byarcadia-app-copy`. Called by another skill, return the list to it instead.

The pass is done when the app's Gate is green, the replays pass, and every small row is fixed or has
another size.
