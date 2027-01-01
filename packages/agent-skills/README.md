# @byarcadia-app/agent-skills

The agent skills every byArcadia Expo app uses, from the vendors that write them, each pinned to a
commit, and nine skills of its own, each described under [Agent skill](#agent-skill). The Package holds
no runtime code: the app installs it as a dev dependency, and the `skills` CLI puts every skill in the
app's `.agents/skills/` and `.claude/skills/`.

## Install

```bash
pnpm add -D @byarcadia-app/agent-skills
```

## Peers

The Package has no peer dependencies.

## Setup

Install the Package, then sync the skills once, and again after the Package is bumped:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

`sync` reads the `skills` field of the Package's `package.json`, fetches each skill at the commit
named there into `.agents/skills/`, links the Package's own skills from `node_modules` beside them,
links every one into `.claude/skills/`, and records them all, with their commits, in the app's
`skills-lock.json`.

The `skills` field names:

| source                         | skills                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `expo/skills`                  | `expo-overview`, `expo-router`, `expo-ui`, `expo-upgrade`                                 |
| `software-mansion-labs/skills` | `react-native-best-practices`                                                             |
| `heroui-inc/heroui`            | `heroui-native`                                                                           |
| `uni-stack/uniwind`            | `uniwind`                                                                                 |
| `emilkowalski/skills`          | `animate-expo`, `apple-design`, `break-ui`, `find-animation-opportunities`, `learn-taste` |

Each entry pins a full 40-character commit SHA as its `ref`, so every app that installs one version
of the Package gets the same skills. A bump of the Package moves them. A `ref` is a commit at least
seven days old, as a dependency is ([ADR 0004](../../docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)).

A skill joins the field when every byArcadia app uses it and a rule of `byarcadia-app-stack-rules`
must win over it. A skill one app uses, or one that needs no rule over it, the app adds itself.

## Exports

The Package has no exports: it holds no code.

## Errors

The Package throws nothing: it holds no code. A `sync` that cannot fetch a commit says so and leaves
the skills it had.

## Testing

The Package needs no fakes: it holds no code. The Gate's `skill-sections` Check reads its skills,
and its `agents-map` Check reads the links to them.

## Agent skill

The Package ships each skill below under `skills/`, beside `CHANGELOG.md`, and the `skills` field above. Sync them with the command in [Setup](#setup).

### byarcadia-app-design

The design rules every Consumer App shares, `skills/byarcadia-app-design/`, for the agent that draws
a Board or builds a screen:

- what is fixed in every app, and what is the app's own;
- the choice of a new app's look, by
  [`direction.md`](skills/byarcadia-app-design/references/direction.md): three directions that differ
  in layout, planned against real rivals in the App Store and compared by a fresh agent.
  `docs/design/direction.md`, which [the Starter](../../starter/docs/design/direction.md) ships as an
  open template, records the dev's pick;
- when a screen is done: seen on the smallest iPhone, in the longest language and at the largest text;
- the Screen States, and the rules of interaction, layout, sheets, settings, the paywall, motion,
  charts and printed pages;
- where a correction of the dev goes: a Foundation issue labelled `needs-triage` when it holds for
  every app, the app's own design rules when it holds for one.

An app keeps only its exceptions, in its own design rules, and those win. The skill links to
`apple-design`, `animate-expo`, `find-animation-opportunities` and `learn-taste` rather than
repeating them.

### byarcadia-app-feedback

The way from a rough list of remarks to a verdict on each, `skills/byarcadia-app-feedback/`, for the
agent the dev hands the list to:

- each remark gets a number, its screen and its Board, and the dev sees that list first;
- research comes next, on the app's other screens too, then questions, then one issue that records
  the round;
- a ticket changes the Board and the code together;
- a remark that holds for every app becomes a Foundation issue labelled `needs-triage`;
- after the merge a fresh agent answers fixed, partly or not fixed for each remark, on screenshots.

It asks through the `grilling` and `domain-modeling` skills and ends by naming `/to-tickets`, which
only the dev starts. An app copied from the Starter has all three.

### byarcadia-app-copy

The words of an app, `skills/byarcadia-app-copy/`, in the app, its App Store listing and its store
images. The app writes down its message and its own voice once, in `docs/product/message.md`, which
[the Starter](../../starter/docs/product/message.md) ships as an open template. A request opens only
the files it needs:

- **to settle the message**: the fields filled from the brief and the spec, each with its source, and
  the same four texts in two or three voices, so the dev chooses by reading;
- **to write** the words of a screen, a paywall, a listing or a store image;
- **to review** them, first for the product and then for each language.

All three follow one set of rules,
[`words.md`](skills/byarcadia-app-copy/references/words.md). The review has:

- one reader of the source language who asks whether the words do their job for the product, by
  [`product-reviewer.md`](skills/byarcadia-app-copy/references/product-reviewer.md): at most fifteen
  rows, each with the person, the moment and what they lose;
- every Locale the app or its listing ships, each read by an agent of its own against the source
  language and the app's glossary, by [`reviewer.md`](skills/byarcadia-app-copy/references/reviewer.md);
- spelling, natural wording, one word for one thing, clarity, tone, and length where space is short;
- each text that promises what the app does not do, and each place a privacy promise stands;
- one table for the product and one per language, with the text, the proposal and the reason. Nothing
  changes before the dev agrees.

The dev runs it on its own, and another skill can call it.

### byarcadia-app-store-shots

The App Store images, `skills/byarcadia-app-store-shots/`, made by one method in every app and every
language:

- the 6.9" screenshots, one universal asset for the header and the search results, and an iPhone Duo
  set that may come after the first release;
- byArcadia's own rules: one scene through the set, one idea per headline, one real thing that stands
  out, all light or all dark, and a check as a thumbnail, in a composition that is the app's own;
- a storyboard the dev agrees to, one Board, and the `store` commands of `@byarcadia-app/scripts`
  ([`board.md`](skills/byarcadia-app-store-shots/references/board.md));
- the words, written and reviewed through `byarcadia-app-copy`, and the sizes against App Store Connect;
- the dev approves the images and runs the upload.

It links to `app-store-screenshots` of ParthJadhav, `apple-design` and Apple's asset best practices
rather than repeating them.

### byarcadia-app-polish

One pass over the whole app before a store build, `skills/byarcadia-app-polish/`:

- every screen on the smallest iPhone, at the largest text, in dark mode and in the longest language,
  with every Screen State and the worst realistic data;
- iPhone Duo folded and open, asked four things: nothing under the clock or in its side column, every
  text readable, every sheet closable, every action reachable;
- about four recorded replays of the critical paths, by
  [`replays.md`](skills/byarcadia-app-polish/references/replays.md);
- the moves between the screens: a toast over each kind of button, and each route with an id opened by
  a link, from another tab and over a sheet;
- the words, through `byarcadia-app-copy`;
- one list with a screenshot, a size and a proposal for each defect. The small ones are fixed, and the
  rest wait for the dev.

A question about one condition, such as iPhone Duo, or a request for the replays runs only the steps it
needs.

### byarcadia-app-release

The way from an approved design to App Review, `skills/byarcadia-app-release/`, in an ordered list
that says for each step whether a script, an agent or the dev does it, and what Apple keeps for good:

- beside the code, once the design is approved: the name and the App Store Connect record, the
  agreements, the keywords, the in-app purchases with RevenueCat, the price, and the App Privacy
  answers;
- near the end: `byarcadia-app-polish`, the listing in every language through `byarcadia-app-copy`,
  the images through `byarcadia-app-store-shots`, the App Review notes, and, for an app with a site,
  the dev's run of `byarcadia-app-website-sync` in the site's repository;
- the App Store data: `store/`, the prices files and their checks in the Gate, by
  [`store-data.md`](skills/byarcadia-app-release/references/store-data.md);
- at submission: the build, `bascripts store status`, and a list of what the dev clicks by hand.

The dev submits, applies a price and creates a product; the skill hands them the command or the page.
How a step is done stands in one reference per phase, or in the skill, doc or command it names. The code, the work on the site and
marketing after the launch are outside it.

### byarcadia-app-structure

Where a file goes inside a Module, `shared/` and `infra/<name>/`, one folder for each use case, and how
to split a folder that has grown, `skills/byarcadia-app-structure/`.
[ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md) holds the reasons and
[`oxlint-config`](../../tools/oxlint-config/README.md#the-folders-of-src-folderproblems) the checks.

### byarcadia-app-stack-rules

The rules over the vendor skills, `skills/byarcadia-app-stack-rules/`. The vendors write for any app; where
their advice clashes with this one's, the rules win:

- `pnpm` and `pnpm dlx` for every install, never `npm`, `npx`, `yarn` or `bun`;
- a Package before code of the app's own, with one line for each on when to install it, since a Package
  that is not installed brings no skill;
- Uniwind's `className`, never `StyleSheet` or NativeWind;
- an agent never runs Metro or `expo run:ios` in the foreground;
- the router's sitemap is off, and a `+not-found` route leads to the first screen;
- a detail opened by a link, another tab or a sheet gets a screen of its own over its list, and one
  function opens it;
- `apple-design`'s web code is written with Reanimated, Gesture Handler and `@byarcadia-app/ui`;
- `animate-expo` plays haptics, Reduce Motion, springs and the press of a button through
  `@byarcadia-app/ui`;
- `find-animation-opportunities` hunts in React Native, not in web code;
- sheets, settings rows and switches come from `@byarcadia-app/ui`, and a native control it lacks, such
  as a picker or a slider, from `@expo/ui`;
- `break-ui` gives its data catalogue, not its CSS;
- `learn-taste` writes into the app's design rules, never a new `DESIGN.md`;
- an agent never sends a skill's feedback to its vendor;
- a skill's advice to start in Expo Go is skipped.

### byarcadia-app-app-setup

The Package's skill for a new Consumer App, `skills/byarcadia-app-app-setup/`. A new app is a copy of
the [Starter](../../GLOSSARY.md), `starter/` of this repository, made by
[`pnpm new-app`](../../tools/new-app/README.md)
([ADR 0022](../../docs/adr/0022-a-new-app-is-copied-from-the-starter.md)). The skill runs the command
and keeps what a copy cannot do, saying for each step what the dev does and what the agent does:

- name, bundle id, analytics or none, how the app earns, and widgets and a Live Activity;
- the machine's agent config (`dw-sdlc setup`) and the remote repository;
- the EAS project, Sentry, PostHog, RevenueCat and the keys, which the dev types and the agent never
  asks for;
- the app's message and voice, through `byarcadia-app-copy`, then its look, through
  `byarcadia-app-design`, before the first Board.

The App Store side is `byarcadia-app-release`, once the design is approved.

The config, the root layout, the Layers of `src/`
([ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)), CI and the agent docs and
skills come with the copy, as do its git hooks, so the skill repeats none of them.

## Source

The Package is new to Foundation and holds no code read from a Source App.

## License

MIT
