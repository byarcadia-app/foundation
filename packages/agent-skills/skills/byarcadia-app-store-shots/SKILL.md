---
name: byarcadia-app-store-shots
description: "Make a byArcadia app's App Store images in every language. Use for its screenshots, header or search image or iPhone Duo set: a new one, a correction, a stale one, or whether they are ready to upload. A new language or a changed screen makes the set stale. Use it too when another skill needs the images for a release. Not for reviewing the words on them or in the listing: that is byarcadia-app-copy."
---

# Make an app's store images

A store image is an advertisement made of the real app. The set is drawn on one Board, exported by
`bascripts`, and seen by the dev before anything reaches App Store Connect. You take it as far as
the plan of the upload; the dev approves the images and runs the upload.

| set              | when                                 | size in px                                                    | file                                       |
| ---------------- | ------------------------------------ | ------------------------------------------------------------- | ------------------------------------------ |
| 6.9" screenshots | always                               | 1320 × 2868                                                   | `store/shots/<locale>/<NN>-<slug>.png`     |
| universal asset  | always                               | 5244 × 2950                                                   | `store/shots/<locale>/universal.png`       |
| iPhone Duo       | when the dev asks; it can come later | 2853 × 2007 or 2007 × 2853, one orientation for the whole set | `store/shots/<locale>/duo/<NN>-<slug>.png` |

A first release can go out with no iPhone Duo set until Apple requires one. Apple's
[screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
say from when, and for which builds: tell the dev the date whenever the app has no such set.

Where to start:

- **A new set**: step 1, then every step in order.
- **A correction, a new language or a changed screen**: the step it touches, then on from there.
  Every changed image passes steps 4 to 7 again.
- **"Are the images ready?"**: steps 1 and 5 on the images as they are. Answer with one row for each
  break: the image, the rule and the mend. Change nothing before the dev picks; a set that breaks
  the rules of its order or its scene goes back to step 2.

## The rules

These hold in every app. An app writes down only its exceptions, in its design rules or in its own
doc on store images, and those win. A set an app drew by another method is no exception until its
docs say so: name the difference and let the dev decide.

**The set**

- **It reads as one scene.** One ground, one light and one motif, the app's own from its
  direction, `docs/design/direction.md`, or its design rules, run through all the frames, so that
  side by side they are one picture. Each frame still makes sense alone, since the search results
  show only the first ones: the ground, the motif and even a phone may cross the edge between two
  frames, while a word, a number or a face stays whole in one.
- **It is all light or all dark.** Every ground, every app screen and everything lifted from one
  has the same appearance, a widget included. A surface iOS only draws dark has no place in a light
  set.
- **The order sells.** Frame 1 is the main benefit, and the only one most people see. Frame 2 is
  what sets the app apart. Then one feature a frame, the strongest first.
- **The last frame closes the set.** Its headline sums up the app or earns trust, and its picture is
  the thing the app gives, composed unlike the frames before it: one more feature at the end reads
  as more of the same.
- **More than half of the frames show the app in use**, or [App Review refuses the
  set](https://developer.apple.com/help/app-review/guideline-reference/2-3-3-screenshots). Count
  strictly: a frame counts when a screen of the app is readable on it, and a widget or the Lock
  Screen does not. So a set of four needs three such frames: with a last frame that shows no screen,
  it has no room for one that shows only a widget.

**A frame**

- **One idea per headline.** A headline that needs "and" to join two benefits is two frames, or one
  benefit too many. It says what the person gets, in short words, in the same place and type in
  every frame but the last, which may move it.
- **One real thing stands out.** A card, a chart, a row, a widget, a notification: the part of the
  screen the headline speaks of, clearly larger than the phone would show it. Two such things
  compete, and none leaves a plain screenshot. It holds what the app really draws, never an
  ornament.
- **The composition is the app's own**: where the phone stands, or whether there is one, and how the
  one thing stands out. It follows the app's direction, so that with the name covered the set
  could not be another app's.
- **No empty screens.** Each screen is full of believable data of one person, with numbers that
  agree from frame to frame and the names, dates, clock and units of the Locale. The set keeps to
  one place and one day, unless a frame's headline is about another.
- **What it shows, the app does.** Every screen and number is one the built app can show. A feature
  that is planned stays out.
- **It works as a thumbnail.** At 160 px wide the headline reads and the one thing that stands
  out is recognisable.

**The universal asset**

- One idea: the motif and at most one short line. It is a picture of its own, and no screenshot
  stretched wide.
- App Store Connect crops it to the header and to the search result. The line, and the part of the
  motif without which the picture says nothing, stand in the safe area of Apple's [creative assets
  specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications);
  the ground fills the rest.
- No price, discount, web address or Apple award.

**The iPhone Duo set**

- The same story and scene, laid out anew for the wider frame, with screens the app draws at the Duo
  size. A stretched iPhone screen shows that the app is not ready for it.
- `bascripts` takes the inner display. Landscape is how an open Duo is held; take portrait when the
  app's landscape shows nothing more.

## The sources

The craft behind the rules lives here; open a source when its row's task comes up. Where one clashes
with the rules above, the rules win.

| source                                                                                                                                | open it for                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`app-store-screenshots`](https://github.com/ParthJadhav/app-store-screenshots/tree/main/skills/app-store-screenshots) by ParthJadhav | headlines (`copy-ideas.md`), composition ("Visual Design Principles"), iPhone Duo (`iphone-duo.md`) |
| `apple-design`, synced beside this skill                                                                                              | type, depth and materials                                                                           |
| Apple's [asset best practices](https://developer.apple.com/app-store/asset-best-practices/)                                           | what Apple allows and advises for each asset                                                        |

Read `app-store-screenshots` for its advice and leave its workflow: its Next.js editor and its
export are replaced by the Board and `bascripts`. Three pieces of its advice give way too: dark
frames for rhythm, a scene across only one or two pairs of frames, and a wall of features or phones
as the last frame.

## 1. Take stock

Read the app's direction and design rules, its product docs, `store/listing/listing.json` for the
Locales, and the store Board, `docs/design/boards/store/Shots.dc.html`, when there is one. Look at
the app's finished screens, on its Boards and in the running app.

An app with no `store/listing/listing.json` has no Locales to draw for: that file comes first, by
"The brand and the Locales" in `references/store-data.md` of the `byarcadia-app-release` skill.

Done when you can name the sets to make, the Locales, the app's motif, and the built screens that
sell it.

## 2. Agree on the storyboard

Give the dev one table before drawing, in the source language as `byarcadia-app-copy` settles it. That
skill writes the headlines too, by the app's message and voice.
Where two Locales speak that language, take the first in `listing.json`. Words are cheap to change,
and a drawn set in four languages is not.

| #   | headline | the screen and its data | what stands out |
| --- | -------- | ----------------------- | --------------- |

Under it: the scene, the composition of a frame and of the last one, light or dark, the line of the
universal asset, and how many frames of how many show the app in use. Four to six frames say most
apps; App Store Connect takes ten. Offer a second headline where you hesitate.

Done when the dev has agreed to the table.

## 3. Draw the Board

Draw every set in every Locale on the store Board, as
[`references/board.md`](references/board.md) says: it holds the names, the sizes in points and what
the export refuses. Start with the source language and look at it as a thumbnail before you draw the
others.

`byarcadia-app-copy` writes each other Locale's headline anew for that language. Give it line breaks
of its own. The words on the app's screens are those of its bundles.

Done when the Board holds the same frames for every Locale of `listing.json`.

## 4. Export

Export with `pnpm store:shots`, by [`references/board.md`](references/board.md). It replaces
`store/shots/` whole, so a PNG is never edited by hand.

Done when the export exits 0 and `git status store/shots` lists the images you meant to change and
no other.

## 5. Check the images

Check the exported PNGs, not the Board:

1. **The rules.** Look at every image, whole and at 160 px wide (`sips --resampleWidth 160 <png>
   --out <temporary file>`), and hold it to each rule above. An image cannot show whether the app
   does what it says: hold its screens and numbers against the running app or the code. Then look at
   each set side by side, for the scene. A longer language breaks a headline or a screen that held
   in the source language, so look at each one.
2. **The words.** Call `byarcadia-app-copy` for the store images in every Locale. It returns its
   tables, which you show the dev in step 6.
3. **The files.** `pnpm exec bascripts store shots --offline`.
4. **The sizes, against App Store Connect.** `pnpm store:shots-sync`, without a flag, only prints a
   plan: it asks App Store Connect which sizes it takes now, and refuses when one of ours is not
   among them. Before the app has a version there to plan for, look every size up in
   `asc asset-library specs`: one of its `imageSpecs` has to hold the size in its `dimensions` and
   the placement type in its `compatiblePlacementTypes`. Run the plan before the upload.

Mend what breaks a rule on the Board and export again. When the dev only asked whether the images
are ready, the answer ends here, with the breaks listed and nothing changed.

Done when every image has passed each rule or has its break listed for the dev, copy has answered
for every Locale, and the sizes stand in App Store Connect's own list.

## 6. The dev looks and approves

Put the images in front of the dev: one local HTML page, in a temporary folder, with a row for each
set of each Locale side by side in store order, the same row at 160 px wide, and the universal asset
at the end. Open it for them. Beside it, give the tables of `byarcadia-app-copy` and anything you
are unsure of, and ask two things: which rows to apply, and whether they approve the images.

Have `byarcadia-app-copy` apply the agreed rows on the Board and review the texts that waited for the
dev's decision. Then go through steps 4 and 5 again, the words only where one changed since, and show
what changed. Only
the dev's yes to the images as they now are is an approval: a yes to the storyboard, to an earlier
export or to one language covers nothing else.

Done when the dev has approved every image that stands in `store/shots/`.

## 7. Hand over the upload

Commit the Board and `store/shots/` together. Then run `pnpm store:shots-sync` once more, tell the
dev what the plan uploads, places and removes, and give them the command that applies it, which asks
once more and runs only at their terminal:

```sh
pnpm store:shots-sync --confirm
```

After it, `pnpm store:shots-sync --check` exits 0 when App Store Connect holds the approved set.
Then the dev looks at the header and the search result in App Store Connect's own preview, since
Apple decides the crop.

Done when the dev has the plan and the command, or, once they ran it, when `--check` exits 0.
