---
name: byarcadia-app-design
description: "The design rules and Screen States all byArcadia apps share, and the choice of an app's own look. Use before drawing a Board, building or changing a screen, sheet or paywall, when a new app needs its look or direction, and when the dev corrects how something looks or behaves. Covers headers, scrolling, spacing, lists, row actions, settings, onboarding, the empty, loading and failed states, drawings, motion, charts and printed or shared pages."
---

# byArcadia design rules

The rules every byArcadia app shares, on the Board and in the code. A Board is the drawn design of a
screen.

An app writes down only its **exceptions**, in the file its `AGENTS.md` routes design rules to, such
as `docs/design/rules.md`. Read that file with this one: where the two differ, the app's wins. An app
with no repository yet has no exceptions.

In code, `@byarcadia-app/ui` holds the screen frame, the insets, the headers, the glass buttons, the
settings rows and the sheets. Take its export by the `byarcadia-app-ui` skill, rather than a value of
the screen's own.

## What is fixed, and what is the app's own

Be plain in the left column and bold in the right one. The left makes an app honest and at home on
iOS; an app that is plain in the right one too looks like every other.

| the same in every app                                                          | the app's own                                       |
| ------------------------------------------------------------------------------ | --------------------------------------------------- |
| navigation, system controls, sheets, the shape of Settings, the Screen States  | ground, neutral colours, accent, display type       |
| accessibility, light and dark, Reduce Motion, contrast                         | the layout of the main screen and of the lists      |
| the honesty of the paywall: the price stated once, one button, the small links | the scene of the paywall, and how it shows benefits |
| what a store image may claim and show                                          | the scene and composition of the store images       |
| no ornament on a work screen                                                   | how a work screen presents its data                 |

The right column follows the app's direction, `docs/design/direction.md`: read it before you draw. It
decides the look, the layouts, the introduction and the motif, and the paywall and the store images
are composed from them on their own Boards. Where the file is missing or still open and the app has
Boards, its look is in the Boards.

[`references/direction.md`](references/direction.md) holds how the look is chosen. Open it only for a
new app, before its first Board, for a change of the whole look, when the dev wants an app's look
written down, or for a skill of [Craft](#craft) that is not synced.

## Screen States

A Screen State is what a screen shows in place of its content. The list is closed, and each state has
one name on the Board, in the spec and in code:

| state         | the screen shows it when                                      |
| ------------- | ------------------------------------------------------------- |
| loading       | the content is being read and there is none to show yet       |
| empty         | there is nothing yet                                          |
| no results    | there is content, and a search or a filter matches none of it |
| failed        | the content could not be read or made                         |
| offline       | the screen needs a network and there is none                  |
| no permission | the screen needs an iOS permission the person has not given   |
| working       | something the person asked for is under way                   |
| locked        | the person has to buy or unlock before the content shows      |

- The Board of each screen draws every state of the list, or marks it "does not apply". The Board is
  done when all eight have one or the other.
- A screen with a state still undecided does not go to implementation: ask the dev for the decision.
- A refresh that fails keeps the data on the screen and says so in a small notice.
- Loading appears after about 300 ms, so a quick read shows no flash.
- A failed state offers a way to try again.

## Done where it is tightest

A new or changed screen is done once you have seen it where it is tightest. Do it with the screen, not in
the pass before a store build, where the same defect costs a second round. Tightest is three
conditions at once:

- the smallest iPhone that runs the app's lowest iOS, `ios.deploymentTarget` of `app.config.ts`, such
  as `iPhone SE (3rd generation)`, on any installed runtime;
- the longest language, the one whose bundle is longest on the texts of this screen;
- the largest text size, `accessibility-extra-extra-extra-large`.

Set them the way the app's simulator doc says, or step 4 of `byarcadia-app-polish` where it says
nothing. Open a screenshot of the top and of the end of the scroll, in each Screen State you drew or
changed:

- every text is whole: it wraps, and nothing cuts it or covers it;
- every button and field is in view or within the scroll, and its label fits;
- a sheet still shows its "×", and the pinned button leaves room to read the content.

Mend what fails, then look once more at the defaults, in light and in dark. Done when each of these
screenshots is opened and passes, and the pull request lists them, one row each.

## Interaction

- **A platform limit in the MVP gets one honest line and a hard cap.** When iOS limits a feature, say
  so in one line and cap it, with no battery checks, automatic resume or status notifications around
  it: each such branch needs its own test on a device. Data that would otherwise lie is the
  exception: a gap in a measurement is stored and shown as a gap.
- **One action is the large button when it matters most**, and the other stands under it as plain
  text. Two equal buttons side by side are for actions of equal weight. An action never takes the
  place where its opposite usually stands.
- **A flow asks one question at a time.** A field appears after the answer it depends on, and a
  choice that is not needed yet waits, never ahead of the first result. Leaving at any step loses
  nothing.
- **What a person adds, they can see, change and delete**, items and their own labels alike, and a
  delete has "Undo". "Delete all data" asks first instead. A value the app measured is never
  editable.
- **A row that leaves the app ends with "↗", one that goes deeper with "›"**, so the person knows
  before the tap. Privacy Policy, Terms of Use, Rate and the iPhone Settings leave the app.

## Scroll, headers and spacing

- **The screen frame owns the safe area, the side insets and the keyboard.** A screen computes no
  inset of its own.
- **16 pt of gutter at each side, 24 pt between blocks.** A page of a pager, such as onboarding,
  takes 24 pt at the sides.
- **Content scrolls; the primary button stays pinned below it** and rides the keyboard.
- **One header per screen**, the native bar or the screen's own, never both. The screen's large title
  moves into it as it scrolls away.
- **The main screen may lead with the app's mark and name** in place of the screen's name, with tabs
  too, when its tab or its content says what the screen is. Every other tab leads with the name of
  its screen.
- **Content passes under the header and fades out softly there**, on every screen that scrolls, tabs
  and sheets alike. A header that stands above the scroll area, or a band that stops at a hairline,
  cuts a letter or a large figure in two. A transparent native bar of iOS 26 ends softly by
  `scrollEdgeEffects: { top: "soft" }`; a header of the screen's own by `headerEdge="soft"` on
  `UiProviders`, with a `ScrollHeader` in a `ScreenLayout` whose `headerMode` is `"floating"`. A
  sheet passes the colour of its ground in the `className` of its `ScreenLayout`, such as
  `bg-overlay`, or the fade shows as a patch. Under Reduce Transparency the band stays solid, with
  its hairline.
- **Buttons in a bar are native glass circles of 44 pt.** Large primary buttons, second buttons and
  chips are solid. Glass is for chrome that floats over content: content, cards, forms and lists are
  plain.
- **Going back is a plain "<" in a glass circle**, with no name beside it: the title of the screen
  says where the person is.

## Rating prompt

No Board draws a question before the native prompt. Before you place the prompt, read
[The moment](https://github.com/byarcadia-app/foundation/blob/main/packages/store-review/skills/byarcadia-app-store-review/references/asking.md#the-moment)
of the `byarcadia-app-store-review` skill.

## Sheets

- **A sheet closes with "×" on the right**, the paywall included, in place of a "Done" or a "Not
  now" in the bar. The sheet's title stands on the row of the "×", not under it.
- **A form that opens by itself after an action ends with a large button, "Done" or its like**,
  pinned at the bottom as the `footer` of the sheet's frame, and one short line says the thing is
  saved. With "×" alone a person who filled it in looks for a way to save, and cannot tell whether
  closing keeps the entry. The "×" stays and keeps the entry too.
- **A word in the bar is an action that changes something.**
- **An action that would take the right side, such as delete, goes to the bottom of the sheet.**

## A list of saved items

- **Every item has a title the person can change.** Until they do, the app composes one from what it
  knows and stores nothing: a title the person empties brings the composed one back. The screen of
  one item leads with that title, not with a measured value.
- **A title field with no title of the person's opens filled with the composed one**, so they can
  change a part of it, and saving it unchanged stores nothing. Emptied, the field shows the composed
  title as its placeholder, an exception to the placeholder rule of `byarcadia-app-copy`: it is what
  the item is called while the field stays empty.
- **A row holds what tells one item from the next at a glance**: the title, its main figure and a
  picture of its content, each always in the same place. How the row lays them out is the app's own.
- **Search is there from the first item**, as a magnifier in the bar. It covers every word the person
  wrote, and draws the "no results" state.
- **A filter shows only when it would hide some items and keep some.**
- **A summary over the list stays only when it helps to find an item or to decide something.**
- **The counter of a free limit says beside it what does not count.** To a person whose item was an
  exception, the counter looks broken otherwise.

## Actions on an item

- **The "…" menu is the native one**, with a symbol on every item, and delete in a group of its own.
  `byarcadia-app-stack-rules` names the component.
- **A swiped row and its actions are one shape**, with no gap and no notch: the outer shape clips
  both, and the row drops its own corners while it is open. Each action has a symbol over its word,
  and one row is open at a time.

## Settings

Settings has one shape, so a person who knows one app finds the same thing in the next: the Pro card,
titled groups by theme, Help, About, "Delete all data" and the version. About holds what the app is,
Privacy, Terms, the licences and the introduction again.

## Paywall

- **One button.** Restore, Terms and Privacy are a row of small links under it.
- **One scene, up to three benefits, and the price stated once.** An empty sheet sells nothing, and a
  busy one hides what the person gets and what it costs. The scene comes from the motif, and the
  benefits stand in it or beside it, as text a person can read without the picture.
- **The amount billed is the largest price.** An annual plan leads with the annual price; its price a
  month, or the saving, stands smaller under it
  ([Apple](https://developer.apple.com/app-store/subscriptions/)).
- **A subscription names itself, its length and its renewal**, and a free trial its length and the
  price after it, all before the button and each read from the store.
- **The trial and the price stay as they first showed.** A switch that turns the trial on, and a
  discount offered as the paywall closes, are what developers report rejections for: a rescue offer
  comes on a later day.
- **A benefit is marked as owned after the purchase**, such as with a tick, and not before it.

## Illustration and motion

- **Each app has one motif**, one object or scene of that app, picked with its direction, and every
  drawing of the app comes from it.
- **The introduction, an empty state, a failed state with a way out and the paywall each carry a
  drawing** from the motif, never a generic icon: they make the app feel finished and its own.
- **A work screen carries no drawing, and the idea of the app still shows there**, in how it presents
  its data. A shape that stands for a value, such as a level, is data; one that would look the same
  with other values is a drawing. A list that would look the same in any app has lost the idea.
- **Each drawing has a motion, a light form, a dark form and a Reduce Motion form.**

| motion helps                                       | motion does not help                        |
| -------------------------------------------------- | ------------------------------------------- |
| a drawing, on the screens that carry one           | a work screen, as decoration                |
| work in progress: it always moves                  | an action a person repeats many times a day |
| something appearing that would otherwise pop in    | data the person is reading or comparing     |
| success of what the person did, and a button press | a transition iOS already animates           |

Work in progress never shows "0%" or a still grey line of text, which reads as frozen. Under Reduce
Motion every motion becomes a fade or stands still.

## Words on a screen

`byarcadia-app-copy` writes the words of a Board and a screen, by the app's message and voice, and
reviews the finished ones in every language. Call it before you draw a screen with words of its own,
such as an introduction, an empty state, an error or a paywall. Which texts a screen holds at all, its
default names and placeholders included, is settled by
"A text earns its place" in `references/words.md` of that skill: read it before you draw a form, a
result or an empty field.

## Charts

- **A chart on a Board is drawn from data the app can really have**, through the app's own rules.
  Every number on the screen agrees with the chart, and a mark is never wider than the time it stands
  for, except for a stated minimum width.
- **On a scale, a bar or a track, colour marks only what was measured**, and the rest is one neutral
  tone. Colour on the empty part draws the eye to where there is nothing to read.

## Printed and shared pages

- **A printed or shared page is a document, not a screen of the app**, since it reaches people who
  never saw the app: white, black and grey, a block of facts (what, when, with which device), tables
  with units and a chart with an axis, with no large claim, accent colour or cards. One "Simple /
  Detailed" switch serves a person who needs every number, rather than a second kind of report.

## When the dev corrects a design

Decide where the correction holds, and record it there. It is done when it stands in one of the two
places:

- **Every app:** an issue in Foundation labelled `needs-triage`,
  `gh issue create --repo byarcadia-app/foundation --label needs-triage`. Foundation is public: state
  the rule, its reason and the class of screen, and name no app and none of its data.
- **This app alone:** its design rules, the exceptions file above, with the rule and its reason.

## Craft

These skills, synced beside this one, hold the craft; open the one the task needs. Where their advice
clashes with this stack, `byarcadia-app-stack-rules` says what wins.

Where one is not synced, [`references/direction.md`](references/direction.md#a-craft-skill-that-is-not-synced)
says how to read it: open that section alone.

| skill                          | open it for                                            |
| ------------------------------ | ------------------------------------------------------ |
| `apple-design`                 | Apple's approach to gestures, springs, depth and type  |
| `animate-expo`                 | building a motion in React Native                      |
| `find-animation-opportunities` | looking for where a screen lacks motion                |
| `learn-taste`                  | turning corrections into rules; only the dev starts it |
