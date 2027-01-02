# @byarcadia-app/agent-skills

## 0.16.3

### Patch Changes

- 68c1fb1: The usage notice may stand on any page of the introduction. The first page stays the default. An app
  that picks a later one accepts that a person who skips the introduction before it does not see the
  notice there, and records the choice in an ADR of its own. The `analytics` skill and README,
  `byarcadia-app-app-setup` and `byarcadia-app-copy` say so.

## 0.16.2

### Patch Changes

- cfbc4ef: An unknown link no longer closes an unread onboarding in an app that follows the skills.
  `byarcadia-app-stack-rules` and `byarcadia-app-ui` say that an onboarding opened as a modal over the
  first screen needs `createRedirectSystemPath` in `+native-intent.tsx`, with no `FirstRunGate`.

  An app with such an onboarding and no guard adds it, with its own flag:

  ```ts
  // src/app/+native-intent.tsx
  import { createRedirectSystemPath } from "@byarcadia-app/ui";

  import { getStored } from "@/infra/storage";

  export const redirectSystemPath = createRedirectSystemPath({
    isComplete: () => getStored("onboardingComplete"),
  });
  ```

  Until the flag is true the guard stops every link, one to a real screen too: it drops a link to the
  open app, and a link that opens the closed app goes to the first screen.

## 0.16.1

### Patch Changes

- 4814f8f: `byarcadia-app-keywords` takes App Store autocomplete no longer as second evidence of demand: Applyra reads its traffic score from it. Google Trends and the number of ratings of the leaders remain.

## 0.16.0

### Minor Changes

- 9aee0fe: `byarcadia-app-keywords` answers three requests: research an idea or a niche with its competitors, propose a new app's listing with three simulated variants, and look at a released app. `byarcadia-app-release` does the research and the proposal before the App Store Connect record, takes the picked name into it, checks the listing on request before submission, and tracks the keywords and competitors after the release. Research goes to `store/research/<date>-applyra.md`.

  Run the skills sync after the bump. Nothing breaks: an app already in the App Store keeps its listing.

## 0.15.0

### Minor Changes

- 011b33a: A tenth skill of the Package, `byarcadia-app-keywords`, holds how App Store keywords are chosen and judged, with Applyra. `byarcadia-app-release` researches its keywords through it, and adds the app and its tracked keywords to Applyra once it is in the App Store.

  An app takes the `applyra` server from [the Starter's `.mcp.json`](https://github.com/byarcadia-app/foundation/blob/main/starter/.mcp.json), and the dev sets `APPLYRA_API_KEY` in their shell. Nothing breaks.

## 0.14.1

### Patch Changes

- 5476b0b: The `byarcadia-app-app-setup` skill asks whether the new app can keep a copy of its data in the person's iCloud, passes the answer to `pnpm new-app` as `--backup`, and says what the dev does in their Apple account for the container. Nothing breaks: an app that is set up already runs none of it.
- 8eea1b6: `byarcadia-app-stack-rules` says when to install `@byarcadia-app/backup`: for a copy of the app's database in the person's iCloud, brought back after a reinstall.

## 0.14.0

### Minor Changes

- 9ba4de8: The skills close what a new app met by hand. Nothing breaks.

  - `byarcadia-app-design`: a screen is done once it was seen where it is tightest, on the smallest iPhone, in the longest language and at the largest text size.
  - `byarcadia-app-stack-rules`: one line for each Package says when to install it, since a Package that is not installed brings no skill.
  - `byarcadia-app-app-setup` and `byarcadia-app-release` say when to set `EXPO_PUBLIC_APP_STORE_ID`, without which Settings shows no Rate and no Share, and `byarcadia-app-polish` takes the lowest iOS from `ios.deploymentTarget`.
  - `byarcadia-app-storage` lists what "Delete all data" forgets: files made for a share, files still being made, and iCloud copies that show up later.
  - The samples of `byarcadia-app-database`, `byarcadia-app-storage` and `byarcadia-app-ui` import the database through `@/db`, as the Layers ask, and the migration gate stands in `src/db/database-gate.tsx`.

- 8336caa: `bascripts privacy-promises` fails on a text that promises what the phone or a report does with a person's data, such as "your notes stay on your iPhone" or "no report holds your notes", in English, German and Polish. It reads the translations, the permission texts, the listing and the review notes, and names the file, the key and a wording that holds. Nothing breaks: an app that already runs turns it on with one more entry in `gate.steps` of `.ai/agentic.config.json`, and a new app has it from the Starter.

  ```json
  { "command": "pnpm exec bascripts privacy-promises" }
  ```

  A sentence that only says where a thing is, such as a file after a step that failed, goes into `.ai/privacy-promises.json` with its `file`, `key`, `sentence` and `reason`. `@byarcadia-app/scripts/privacy-promises` exports the same phrases as `privacyPromises(text, language)`, for the check of a site.

  `byarcadia-app-copy` says what to write in place of "stays on your iPhone" and "never leaves your iPhone", and looks for a privacy promise in the permission texts and the App Review notes too. Run the skills sync after the bump.

## 0.13.0

### Minor Changes

- 515a1a5: `byarcadia-app-stack-rules` says how an app opens a detail from outside its stack, by a link, another tab or a sheet, so that it shows the item asked for and "<" leads to the list: no `dangerouslySingular` that ignores the id, no `router.dismissTo` to a detail, and one function for every such move. `byarcadia-app-polish` gains a step that checks the moves between screens, with the app closed and open, and a toast over each kind of screen that ends in a button. An app whose `[id]` route shares one screen between ids shows an old item after a link: drop that `dangerouslySingular` and copy the Starter's `routes.test.ts`. Run the skills sync after the bump. Nothing breaks.

## 0.12.1

### Patch Changes

- de9c9c5: `byarcadia-app-design` says how a title field shows the title the app composed: it opens filled with it, saving it unchanged stores nothing, and an emptied field shows it as the placeholder. `byarcadia-app-copy` names that placeholder as its one exception. Run the skills sync after the bump. Nothing breaks.
- de9c9c5: `byarcadia-app-copy` says that a privacy promise says what the app itself does, such as "the app adds no notes to an error report", and never what a report or a phone never holds. A review follows a changed privacy promise through the privacy screen, the introduction, the App Store description, the App Privacy answers and the site's Privacy Policy and landing page, and `byarcadia-app-release` holds the App Privacy answers against all of them. Run the skills sync after the bump. Nothing breaks.
- de9c9c5: `byarcadia-app-stack-rules` says that an app turns expo-router's sitemap off, with `sitemap: false` of the `expo-router` plugin, and has a `+not-found` route that leads to its first screen: any link opens the router's own pages, and the sitemap ends a Release build. An app that already runs adds both, then makes a new build. Run the skills sync after the bump. Nothing breaks.

## 0.12.0

### Minor Changes

- 9bf4600: `byarcadia-app-design` says how a list of saved items, the "…" menu and a swiped row work, that content fades out softly under every header (`headerEdge="soft"` of `@byarcadia-app/ui` 0.30.0), that a sheet's title stands on the row of its "×", that a form shown after an action ends with "Done", when the main screen leads with the app's mark and name, and what stands beside the counter of a free limit. `byarcadia-app-copy` says which texts earn a place on a screen. `byarcadia-app-stack-rules` takes every menu from iOS, `Stack.Toolbar.Menu` in a native bar and the `Menu` of `@expo/ui` elsewhere, in place of HeroUI's, and gives `collapsable={false}` to a late child of a gesture handler button until 3.5.0. An app that differs on purpose notes the exception in its design rules. Run the skills sync after the bump. Nothing breaks.

## 0.11.3

### Patch Changes

- 9d3aa48: `SheetFrame` frames a native sheet, so an app writes no side inset, height cap or sheet footer of its
  own. With `fits="content"` a form sheet is as tall as its content, scrolls past the tallest sheet and
  ends above the keyboard, with its `footer` always in view. By default the frame fills the sheet and
  the app's own scroll view stands clear of the side insets.

  ```tsx
  <SheetFrame fits="content" barHeight={useHeaderHeight()} footer={<SaveButton />}>
    <NameField />
  </SheetFrame>
  ```

  Nothing breaks. `byarcadia-app-stack-rules` names `SheetFrame` among the frames of a sheet.

## 0.11.2

### Patch Changes

- a67214c: `byarcadia-app-stack-rules` loads before a package is installed or the app is run too, and `byarcadia-app-design` leaves the words on a screen to `byarcadia-app-copy`. The steps of `byarcadia-app-release`, the signing of a widget extension in `byarcadia-app-app-setup` and the simulator notes of `byarcadia-app-polish` stand in references of their own, so each skill opens only what the request needs. No rule changes. Nothing breaks.
- d904a21: `byarcadia-app-structure` says that an app which adopts `folders.test.ts` late also lists `src/shared/` in `crowded`, with the number of its files outside a topic folder. Nothing breaks.

## 0.11.1

### Patch Changes

- 0caa69b: `byarcadia-app-structure` says which Module holds a rule several Modules need, when a file two topics use stays in one of them, how a Module imports another Module and `shared/`, and which `@byarcadia-app/oxlint-config` lets topics import each other. A review of where files lie loads it too. Nothing breaks.

## 0.11.0

### Minor Changes

- 014bc2b: `byarcadia-app-structure` says where a file goes inside a Module, `shared/` and `infra/<name>/`, one folder for each use case, and how to split a folder that has grown. Its checks need `@byarcadia-app/oxlint-config` 0.10.0. Run the skills sync after the bump.

## 0.10.1

### Patch Changes

- 73e94aa: An app that `pnpm new-app` makes from this release with `--widgets` or `--live-activity` passes
  `pnpm peers check`: the release holds `expo-router` at 58.0.33, the newest patch that takes the
  `@expo/ui` which `expo-widgets` takes. In an app that has either and holds a later patch, pin
  `expo-router` to 58.0.33 and have its Dependabot ignore it.

## 0.10.0

### Minor Changes

- cc9466d: `byarcadia-app-design` says what a paywall shows: the amount billed as the largest price, the plan's name, length and renewal, a trial's length and the price after it, and no trial switch or discount as it closes. The `reminders` skill keeps advertising out of notifications, which Apple bars in local ones too.

### Patch Changes

- 07914c4: The `analytics` skill says how an app tells people that it counts usage: one line on the first screen of the introduction, one beside the switch in Settings, and what its privacy policy names. It also shows how an app asks first instead. `byarcadia-app-app-setup` and `byarcadia-app-copy` point there.

## 0.9.1

### Patch Changes

- 208295a: `byarcadia-app-design` sends the choice of the moment for the rating prompt to the `byarcadia-app-store-review` skill, and `byarcadia-app-app-setup` ends with an issue for the prompt, since a new app has no moment to ask at yet.

## 0.9.0

### Minor Changes

- 969739a: `byarcadia-app-design` looks at real rivals in the App Store before it plans the three directions of a new app.

  - **The rivals.** The agent finds six to nine apps that do the same job through Apple's public search, opens their store pictures, and writes down the usual screens, the ideas already taken and the strongest look. A screen no picture shows is "not seen". With no network, the page says the usual screens are from memory.
  - **The comparison.** The fresh agent gets the rivals' pictures too, and names the closest rival of each screen, and in what it is close.
  - **The pick.** Beside each direction the dev reads what a rival already has of it, and the recommendation says why the direction still wins.
  - The pictures belong to their makers: they stay in a temporary folder, out of every repository, issue and pull request.

  Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app that has its direction keeps it.

- a84808e: `byarcadia-app-release` has a step for the app's site before a version goes to App Review.

  - **The look.** The dev runs `/byarcadia-app-website-sync` in the site's repository, the privacy policy first. The step is done once each claim it finds is corrected or waived and the privacy policy matches the App Privacy answers. Nothing else starts the sync, so the list of what is left before a release names it.
  - **The numbers.** The site is step 11. The build, the store status and the list by hand are steps 12 to 14.
  - An app with no site skips the step.

  Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. Add the step to a release issue that is already open.

## 0.8.0

### Minor Changes

- 0f59e48: `byarcadia-app-design` leads the dev to a look of the app's own, and says what is fixed in every app and what is not.

  - **The direction.** For a new app, or a change of the whole look, the skill draws three directions that differ in layout on the main screen, the most ordinary list and the first page of the introduction, in light and in dark. A fresh agent compares them, with the dev's other apps when the dev has an overview. The dev picks by looking, and `docs/design/direction.md` keeps the choice, with each rejected one and its reason.
  - **What is fixed.** One table separates what is the same in every app from what the app decides: its ground, type, accent, layouts, paywall scene and store images.
  - **The paywall** keeps one button, one price and one scene. How it shows the benefits is the app's own.
  - **A work screen** still carries no drawing, and shows the idea of the app in how it presents its data. On a scale or a bar, colour marks only what was measured.
  - `byarcadia-app-store-shots` no longer fixes the composition of a frame or of the last frame, and `byarcadia-app-app-setup` has the direction chosen after the message and before the first Board.

  Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app that has its look keeps it: ask `byarcadia-app-design` to fill `docs/design/direction.md` from its Boards.

## 0.7.0

### Minor Changes

- b43c100: An agent finds each of the eight skills by its description, runs only the steps a request needs, and reads the App Store data in one place.

  - Each description opens with what the skill does and when to use it, so a client that cuts it short keeps both.
  - `byarcadia-app-polish` answers a question about one condition, such as iPhone Duo, or a request for the replays alone, with those steps and no others.
  - `byarcadia-app-release` holds the App Store data in `references/store-data.md`: the brand and the Locales, the record's id, the first pull, the prices files and their checks in the Gate. `byarcadia-app-app-setup` ends with the keys.
  - `byarcadia-app-polish` answers whether the app is ready for a build, and `byarcadia-app-release` whether the release is.
  - `byarcadia-app-stack-rules` says where `@expo/ui` ends: sheets, settings rows and switches come from `@byarcadia-app/ui`, and a native control it lacks from `@expo/ui`.
  - `byarcadia-app-design` reads a craft skill that is not synced at the commit the Package pins.

  Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.

- b3ce981: `byarcadia-app-copy` settles an app's message and voice, writes its words and reviews them for the product, beside the language checks.

  - **The message.** An app keeps what it says about itself and its own voice in `docs/product/message.md`. The skill fills it from the brief and the spec, leaves what nobody answered open, and writes four texts in two or three voices for the dev to choose from.
  - **Writing.** It writes the words of a screen, a paywall, a listing or the headlines of store images by the same rules.
  - **The product review.** One reader of the source language asks whether the words do their job for the product, before the languages are read: at most fifteen rows, numbered `p-1` onwards. Asked for by the dev, the review stops after that table and goes on to the languages once they have decided.
  - `byarcadia-app-app-setup` has the message settled before the first screen, and `byarcadia-app-design`, `byarcadia-app-release` and `byarcadia-app-store-shots` have their words written there.

  Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app made before this release has no message yet: ask for it with `byarcadia-app-copy`.

## 0.6.1

### Patch Changes

- faeb6af: The `byarcadia-app-app-setup` skill sets a new repository so that a squash merge takes the title and the body of the pull request, and its remote step ends when the secrets scan of the first push is green too. Nothing breaks: an app that is set up already runs none of it.

## 0.6.0

### Minor Changes

- 04d29a7: Add the `byarcadia-app-copy` skill, a review of an app's words in every language it ships: the app,
  its App Store listing or its store images. Each Locale gets an agent of its own, and the answer is one
  table of proposals per language; nothing changes before the dev agrees. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
- b0fb68d: Add the `byarcadia-app-release` skill, which leads an app from its approved design to App Review. It
  says for each step whether a script, an agent or the dev does it, and which cannot be undone. The
  submission, the prices and the products stay with the dev. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
- 85d5d0a: Add the `byarcadia-app-store-shots` skill, which takes an app to its App Store images by one method:
  the 6.9" screenshots, the universal asset and, when the dev asks, an iPhone Duo set, in every
  language. The dev sees and approves the images before an upload, and runs the upload. Nothing breaks.
  Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
- f4b5531: Add the `byarcadia-app-polish` skill, one pass over the whole app before a store build. It looks at
  every screen on the smallest iPhone, on iPhone Duo folded and open, at the largest text, in dark mode
  and in the longest language, runs the app's replays of its critical paths, and answers with one list
  of defects, each with a screenshot, a size and a proposal. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
- 11d4606: Add the `byarcadia-app-feedback` skill, which takes the dev's rough list of remarks to tickets and,
  after the merge, to a verdict on each remark by a fresh agent on screenshots. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.

### Patch Changes

- ddc336b: The `byarcadia-app-app-setup` skill asks how the new app earns and passes the answer to
  `pnpm new-app` as `--payments`. Its later steps list the RevenueCat project, its key, the products
  and offerings to create, and the prices file of a Lifetime unlock and of its rescue offer. Nothing
  breaks: an app that is set up already runs none of it.
- 0cc88b0: The `byarcadia-app-app-setup` skill asks whether the new app starts with a widget, a Live Activity or
  both, passes the answer to `pnpm new-app` as `--widgets` and `--live-activity`, and says what the dev
  does in their Apple account for the extension and its app group. Nothing breaks: an app that is set up
  already runs none of it.
- 5457aa6: The plan of `bascripts store shots` checks an iPhone Duo set against App Store Connect at the size its files have, so a landscape set is checked at 2853 × 2007 and no longer at the portrait size. The `byarcadia-app-store-shots` skill has no look-up by hand for a landscape set.

## 0.5.1

### Patch Changes

- 5c8a5de: The `byarcadia-app-app-setup` skill starts a new app with `pnpm new-app`, which copies foundation's
  Starter, and keeps only what a copy cannot do: the name and bundle id, analytics or none, the remote
  repository, the EAS project, Sentry, the keys and the App Store data, each with who does
  it. It no longer says how to write a config file, the root layout or the agent docs of an app, and
  `references/config-files.md` is gone with them. Nothing breaks: an app that is set up already runs
  none of it.
- 0239373: The `byarcadia-app-app-setup` skill has no git hooks step: the Starter holds them, and the install of
  `pnpm new-app` turns them on. A commit lints and formats the staged files, and a push runs
  `pnpm check`. Nothing breaks: an app that is set up already keeps the hooks it has.

## 0.5.0

### Minor Changes

- 9e90151: Add the `byarcadia-app-design` skill, the design rules every app shares with the Screen States each
  Board decides on, and sync `find-animation-opportunities` and `break-ui` of `emilkowalski/skills`.
  An app keeps only its exceptions in its own design rules. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.

### Patch Changes

- 6d42311: The `byarcadia-app-app-setup` skill says which scope `pnpm mcp:setup` gives each MCP server: `expo`
  for the project, `astro` for the developer's account. Nothing breaks.

## 0.4.4

### Patch Changes

- fd6384a: The `byarcadia-app-app-setup` skill passes `headerShownContext` to `UiProviders` and `useScreenOptions()` to the root
  `Stack`, so a new app type-checks and draws the theme background.
- f0a8188: The README follows the outline of every Package README, with its two skills under Agent skill.

## 0.4.3

### Patch Changes

- e86df30: The `byarcadia-app-app-setup` skill keeps the config files of step 2 in `references/config-files.md`, one heading per file, so its `SKILL.md` stays within 500 lines.

## 0.4.2

### Patch Changes

- 4c56689: The `byarcadia-app-app-setup` skill installs the `mattpocock/skills` engineering skills, such as `tdd`, `to-spec`, `triage`, `writing-for-agents` and `domain-modeling`, at the commit Daylight Arc pins, before the docs skeleton that uses them. `pnpm skills:sync` does not install them.
- b48c578: The `byarcadia-app-app-setup` skill links the foundation ADRs behind the release-age excludes, the blocked `@sentry/cli` script and the migrations folder. The `ui` README and skill say that a button that opens a sheet calls `router.navigate`, never `router.push`, so a double tap opens one sheet.

## 0.4.1

### Patch Changes

- 44db052: The `byarcadia-app-app-setup` skill names the newest SDK 58 template version in place of a `sdk-58` tag the template lacks, drops the `metro.config.js` directives a fresh install reports as unused, imports Sentry from `init` as Daylight Arc does, and adds a step for the hooks, the workflows, the shared `.claude/settings.json`, the acknowledgements and the Gate a new app takes on day one, each Step with when it joins. It says which docs an app writes and which it links: a stack ADR is cited from foundation, never copied. The `database` README and the skill wire the database with the app's first table.

## 0.4.0

### Minor Changes

- 336e4e8: The `skills` field adds `animate-expo` from `emilkowalski/skills`, at the commit `apple-design` and `learn-taste` already pin. `byarcadia-app-stack-rules` plays its haptics through the app's `createHaptics`, reads Reduce Motion with `useReduceMotion`, takes its gesture springs from `springConfig`, keeps the press of a button in `pressFeedback`, and skips its greeting when a request is attached.

## 0.3.0

### Minor Changes

- 0a47fe8: The Package ships `byarcadia-app-app-setup`, a skill that sets up a new Consumer App on the stack in order: `create-expo-app` on SDK 58 and `package.json`, the config files the app keeps, the Packages and Tools pinned exactly, `oxlint.config.mts` with the Layers, `app.config.ts` and `eas.json`, the env parse in `src/config/`, the Layers of `src/`, the root layout, the `store/` data, and `pnpm mcp:setup` and `pnpm skills:sync`. It points at `dw-sdlc` for the agent side and at the `writing-for-agents` and `domain-modeling` skills for the docs skeleton.

## 0.2.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.0

### Minor Changes

- c349496: The `skills` field adds `apple-design` and `learn-taste` from `emilkowalski/skills`, pinned to a commit. `byarcadia-app-stack-rules` writes `apple-design`'s web code with Reanimated, Gesture Handler and `@byarcadia-app/ui`, skips its greeting when a request is attached, and sends `learn-taste`'s rules into the app's design rules instead of a new `DESIGN.md`.

## 0.1.1

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. It names the Package the rules ship in.

## 0.1.0

### Minor Changes

- 2d9b932: A new Package with no runtime code. Its `skills` field pins the agent skills of the stack to a commit each: `expo-overview`, `expo-router`, `expo-ui` and `expo-upgrade` from `expo/skills`, `react-native-best-practices`, `heroui-native` and `uniwind`. It ships `byarcadia-app-stack-rules`, which says where these skills clash with an app's rules and the app's rules win. `pnpm dlx skills@1.10.0 sync -a claude-code -y` puts them all in the app's `.agents/skills/` and `.claude/skills/`.
