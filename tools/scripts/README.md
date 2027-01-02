# @byarcadia-app/scripts

The stack scripts of a byArcadia Expo app, one subcommand of the `bascripts` bin each: `mcp setup`
registers the stack's MCP servers with `claude`, `skills sync` installs the stack skills, `types`
writes the declaration files the typecheck reads, `simulator` drives the worktree's iOS simulator,
`licences` writes and checks the acknowledgements file, `privacy-promises` checks what the app's texts
promise about a person's data, `store listing`, `store shots` and `store pricing` sync the app's store data with App
Store Connect, `store price-levels` derives prices by each territory's price level, `store
discounts` prints what an offer takes off its full price, `store shots-export` renders the
Store shots, and `store status` lists what a release still misses. Each is a script the next app would write again.

The subcommands come from Daylight Arc's `scripts/mcp/setup.ts`, the `skills:sync` script of its
`package.json` and `scripts/generate/types.mjs`, at
`41af109`, from its
`scripts/store/`, at `d0a292b`, and from its
`scripts/generate/acknowledgements.mjs`, at `c8cac39`.
Daylight Arc installs the Tool in place of them
([ADR 0013](../../docs/adr/0013-daylight-arc-is-the-source-app.md)).

The tarball ships `CHANGELOG.md`, whose **Breaking:** entries say how to migrate between versions.

## Setup

Install it as an exact dev dependency, and call it from the scripts of the app's `package.json`:

```sh
pnpm add -D -E @byarcadia-app/scripts
```

```json
{
  "scripts": {
    "mcp:setup": "bascripts mcp setup",
    "skills:sync": "bascripts skills sync",
    "generate:types": "bascripts types",
    "acknowledgements": "bascripts licences",
    "acknowledgements:check": "bascripts licences --check",
    "store:listing": "bascripts store listing",
    "store:shots-sync": "bascripts store shots",
    "store:pricing": "bascripts store pricing",
    "store:price-levels": "bascripts store price-levels",
    "store:discounts": "bascripts store discounts --prices store/pricing/offer.json",
    "store:status": "bascripts store status",
    "store:shots": "pnpm --package=playwright@1.65.1 dlx bascripts store shots-export"
  }
}
```

`bascripts` works on the app in its working directory, which a `package.json` script makes the app's
root. [`simulator`](#bascripts-simulator) takes arguments of its own, so it needs no script. The `store` commands work on the git top level of the directory they run in. It lists no CLI
of the app as a dependency: it runs `claude`, `asc` and `xcrun` from the `PATH`, and `agent-device`,
`skills`, `uniwind`, `expo` and `expo-modules-autolinking` from the app's `node_modules/.bin`, and it resolves `expo-router` from the app's root. The app
installs `skills`, `uniwind` and `expo-router` itself. A subcommand that cannot find one exits 1 and
names it.

Any other subcommand, or an argument after one that takes none, prints the usage and exits 2.

## `bascripts mcp setup`

It registers `expo`, and no other server, with the `claude` CLI on this machine, over http:

| server | url                        | scope                      |
| ------ | -------------------------- | -------------------------- |
| `expo` | `https://mcp.expo.dev/mcp` | `local`: this project only |

`expo` serves an Expo project, so each app registers it for itself, and a repository with no Expo
app does not load it. A server a repository needs beside it stands in the repository's own
`.mcp.json`, which [the Starter](../../starter/.mcp.json) ships with one.

It runs `claude mcp get <name>` and skips a server that is already there, else
`claude mcp add --scope <scope> --transport http <name> <url>`. It prints `<name>: registered`,
`skipped` or `failed`, and exits 1 when it failed. It is safe to rerun. It takes no arguments.

It removes no server: one registered on the machine stays until `claude mcp remove` takes it off.

## `bascripts skills sync`

It runs `skills sync -a claude-code -y --no-frozen-lockfile --no-gitignore --include
'@byarcadia-app/*'` from the app's `node_modules/.bin`, with `DISABLE_TELEMETRY=1`, and exits with
its code. That installs the skill of each `@byarcadia-app/*` Package the app depends on. The app's
`.gitignore` stays its own: `skills` 1.11.0 and later otherwise write a managed block of the synced
skills into it.

When the `CI` variable is set, it first removes each skill under `.agents/skills/`
whose `skills-lock.json` entry has a `via` and a `sourceType` other than `node_modules`: a skill
another skill pulled in from its own source. `skills sync` fetches it again at the commit that
source pins, so a CI run never keeps a stale copy. It prints `skills: removed <name>` for each. A
skill with no entry in the lock stays, and so does a lock that is missing, on the first sync.

The lock is parsed with a zod schema: a `skills-lock.json` whose `skills` is not a record of
entries exits 1 with the parse error.

## `bascripts types`

It writes the three declaration files that only the dev server writes otherwise, and CI has none,
so the typecheck needs them. All three are gitignored, at the paths of the Layers of
[ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md):

- `.expo/types/router.d.ts`, the typed routes of `src/app`, from expo-router's own route reader.
  `expo-router` owns its router server, so the command resolves it through `expo-router` and not
  from the app's root.
- `expo-env.d.ts`, the reference to `expo/types`.
- `src/uniwind-types.d.ts`, the declarations that type every `className`, which
  `uniwind generate-artifacts` writes from `src/global.css`.

It exits 1 when expo-router produces no route declaration, when a module it reads from expo-router
is missing a function it calls, and with the code of `uniwind` when that fails.

## `bascripts simulator`

`bascripts simulator <agent-device arguments>` runs the app's own `agent-device` on the iOS simulator
of the worktree it runs in, and exits with its code. `agent-device` is the stack's one simulator
driver ([ADR 0019](../../docs/adr/0019-agent-device-is-the-only-simulator-driver.md)), which the app
installs with `pnpm add -D -E agent-device@0.21.48`; [Versions](#versions) says why not the newest.

```sh
pnpm exec bascripts simulator open com.example.app --relaunch
pnpm exec bascripts simulator snapshot -i
pnpm exec bascripts simulator replay flows/first-start.ad
```

It puts `--platform ios --udid <udid>` ahead of your arguments and adds nothing else. It names no
session: `agent-device` scopes its implicit one to the worktree and the platform
([sessions](https://agent-device.dev/docs/sessions)), and a `--session` of yours goes through. A
`--udid` of yours wins, and an empty one, as of an unset variable, is refused. `help`, `--help`,
`--version` and the commands that refuse `--udid`, such as `daemon` and `mcp`, pass as they are and
need no simulator. Write flags after the command: behind one in front of it that `bascripts` does not
know, the call is taken to need the simulator.

The worktree's simulator is the one `dw-sdlc-simulators` in its git directory lists, a udid a line.
The Sweep of dw-sdlc deletes what that file lists once the worktree goes. Create one and record it:

```sh
udid=$(xcrun simctl create <name> "iPhone 18 Pro") && echo "$udid" >> "$(git rev-parse --git-path dw-sdlc-simulators)"
```

The `&&` keeps a failed `create` out of the file: it prints its error where the udid would be.

| the file lists, of the simulators this machine has | the command                                            |
| -------------------------------------------------- | ------------------------------------------------------ |
| none                                               | exits 1 and says how to create and record one          |
| one that is not booted                             | exits 1 and prints `xcrun simctl bootstatus <udid> -b` |
| several                                            | exits 1 and lists them: pass `--udid`, or leave one    |
| one that is booted                                 | runs `agent-device` on it                              |

It never takes a simulator for being booted, so two worktrees, each with its own file, never drive
the same one. It needs macOS with Xcode, and a git repository.

## `bascripts licences`

`bascripts licences [--check] [--file <path>] [--standard <dir>]` writes the licence of every
package the release app ships, and of its works outside `node_modules`, to one file the app shows in
its acknowledgements screens. Every App Store app owes that list. The command does not show it: the
loader, the screens and the featured list stay in the app.

A package is on the list when the production iOS bundle holds a file of it, or when autolinking
builds its native code into the release app: `expo-font` ships native code the bundle may never
import. A local Expo module of the app's own `modules/` is the app's work, not a package's, so it
stays off the list; its licence is the app's. The bundle comes from `expo export --platform ios --source-maps`, run with no `EXPO_PUBLIC_*`
variable and no `.env.local`, so the list is the same on every machine. The packages are the ones
the root's `dependencies` reach in `node_modules`, through the dependencies and the peer dependencies
of each package. A build tool a production dependency also installs stays off the list, and so does a
platform binary (`os`, `cpu` or `libc` in its `package.json`) and an optional or peer dependency that
is not installed. A peer dependency that stands in the app's own `devDependencies` is no production
dependency: when it ships, the command fails until it moves to `dependencies`.

Each entry is one name and licence text with all its versions. The text is the package's own
`LICENSE`, `LICENCE`, `COPYING` or `UNLICENSE` files, then its `NOTICE`; a package that ships none
gets the standard text of its licence, with its author as holder. A licence with `AND` takes the
standard text of each term, one with `OR` the first term it has a standard text for. A package that
ships only the Apache-2.0 header gets the full Apache-2.0 text after it. Each text is stored once,
in `texts`, and an entry points to it by index.

| flag               | meaning                                                                                      | default                                 |
| ------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------- |
| `--file <path>`    | the file it writes, from the app's root                                                      | `assets/acknowledgements/licences.json` |
| `--standard <dir>` | the standard licence texts, `<id>.txt` each, `<id>` an SPDX id such as `MIT` or `Apache-2.0` | `assets/acknowledgements/standard`      |
| `--check`          | write nothing; exit 1 when the written file differs from what the command collects           |                                         |

`--check` is the app's Gate step. It does not export the bundle again: it takes the packages the
written file lists as the bundle, adds the native packages autolinking resolves now, and collects
the licences of that set. The written file and the collected one must be the same bytes. A bump
that changes a licence text, a version or the native code makes it fail with
``licences: <file> is stale: run `bascripts licences` and commit it``; a listed package that
`node_modules` no longer holds at that version fails too. The command exits 1 when a direct
dependency neither ships nor stands in the app's `unshipped` field, when a package names no licence
and the app names none for it, and when a licence has no standard text.

### The project file

What is specific to the app is data the app keeps, in `project.json` beside the list (so
`assets/acknowledgements/project.json` by default, and the directory of `--file` when that moves).
The Tool holds none of it. It parses the file with a zod schema, and each field is optional; without
the file, or without a field, that field is empty:

```json
{
  "works": [
    {
      "name": "Example Sans",
      "licence": "OFL-1.1",
      "holder": "The Example Authors",
      "files": ["assets/fonts/OFL.txt"]
    }
  ],
  "licenceOf": { "some-package": "BSD-2-Clause" },
  "unshipped": { "some-web-package": "the app builds for iOS only" }
}
```

| field       | holds                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `works`     | the works outside `node_modules` the app ships, such as a font or a data set: `name`, `licence` (an SPDX id), `files` (the paths of its texts from the root) and an optional `holder` |
| `licenceOf` | a package name to the licence of a package whose `package.json` names none                                                                                                            |
| `unshipped` | a direct dependency name to the reason the release app never ships it                                                                                                                 |

A file that is no JSON, has a field of the wrong shape or has a field the Tool does not know (a typo), exits 1 with the path of the file and the
field, such as `assets/acknowledgements/project.json: works.0.files: Too small`.

## `bascripts privacy-promises`

An app decides only what its own code sends. iOS puts its data in an iPhone Backup and writes the
message of a crash, and an SDK adds data of its own. So "your notes stay on your iPhone" and "no
report holds your notes" promise more than an app can hold, and "the app sends your notes nowhere"
does not. `bascripts privacy-promises` fails on the known wordings of the first kind, in English,
German, Polish, French, Spanish and Dutch.

One sentence of that shape passes: that the maker does not receive, see or store payment details, such
as "we never receive your payment details", since Apple takes the payment. It passes only when the
whole sentence says that, with at most Apple as the one that handles the payment before or after it.
"Your payment details or your notes" still fails.

It reads, from the app's root:

- the translations: each `.json` under `src/localization/`;
- the permission texts: the strings of `app.config.ts`, `app.config.js` or `app.json`, and the
  `.json` files it names, such as those of `locales`;
- the listing: `store/listing/app-info/` and `store/listing/version/`;
- the review notes: each `.md` under `store/review/`.

A place the app does not have is passed over, but an app with no translations fails. The language
comes from the path, such as `de` in `app-info/de-DE.json`. A text whose path names none, such as a
review note, is held to the phrases of all six.

A language with no phrases, such as Italian, fails the command: its texts are reported as
`UNCHECKED`, with their files. [A person reads them](#a-language-with-no-phrases) instead.

It is one step of an app's Gate, and takes no argument:

```json
{
  "command": "pnpm exec bascripts privacy-promises",
  "hint": "Say what the app itself does, by the `byarcadia-app-copy` skill."
}
```

Each find names the file, the key, the sentence and an example of a wording that holds. Write that
wording for the app's own data, and only when the code bears it out:

```text
src/localization/en/translation.json settings.privacy
  says: Your notes stay on this iPhone.
  holds: The app keeps your notes on this iPhone and sends none of them.
```

It finds known wordings, not every false promise: the review of the `byarcadia-app-copy` skill reads
the rest.

### An exception

A sentence can read like a promise and only say where a thing is, such as a file after a step that
failed. It goes into `.ai/privacy-promises.json`, with its reason:

```json
{
  "exceptions": [
    {
      "file": "src/localization/en/translation.json",
      "key": "move.failed",
      "sentence": "The old file stays on this iPhone.",
      "reason": "says what the failed move left alone"
    }
  ]
}
```

The `key` of a review note is the heading it stands under. An exception covers that one sentence at
that one place. The command fails on an exception without a reason, and on one that covers nothing,
so a sentence that changes is read again.

### A language with no phrases

Once a person who reads the language has checked its texts, name it under `unchecked` in
`.ai/privacy-promises.json`, with a reason:

```json
{
  "unchecked": [{ "language": "it", "reason": "a native speaker reads each release" }]
}
```

The command then passes, and its last line still names the language as `UNCHECKED`. The entry covers
texts written later too, so the person reads each change. The command fails on an entry without a
reason, and on one whose language no text has or the phrases now cover.

## `bascripts store`

The `listing`, `shots` and `pricing` commands keep the app's store data in git and sync it with App Store Connect
through `asc`. Each prints a plan by default, `--check` exits 1 on a finding, a drift or a refusal,
and `--confirm` applies it after a `y` at a terminal, so an agent and CI never write to the store.
A refusal and a failed `asc` call print `store <command> — <why>` and exit 1; a bad flag does too.

Each of the three also takes `--offline`: it runs the command's offline checks and nothing else, never
calls `asc` and needs neither `asc` nor `eas.json`. It exits 0 when they pass and 1 with the
findings when they fail, and a refusal when combined with `--check`, `--confirm`, `--pull` or
`--stats`. `bascripts store <command> --offline` is the command for an app's Gate, which runs with
no `asc` and no network.

```json
{
  "scripts": {
    "listing:check": "bascripts store listing --offline",
    "shots:check": "bascripts store shots --offline",
    "pricing:check": "bascripts store pricing --offline"
  }
}
```

### The data

The commands read these paths under the root, the git top level of the directory they run in. A
flag points a command at another path.

| path                                            | holds                                                       | flag              |
| ----------------------------------------------- | ----------------------------------------------------------- | ----------------- |
| `store/listing/listing.json`                    | the settings: `brand` and the `locales`, in Apple's codes   | `--listing <dir>` |
| `store/listing/app-info/<locale>.json`          | the app's fields: name, subtitle, privacy policy URL        | `--listing <dir>` |
| `store/listing/version/<version>/<locale>.json` | the version's fields: keywords, description, what's new, …  | `--listing <dir>` |
| `store/listing/blocked-terms.txt`               | the Blocked terms, one per line, `indexed:` to scope one    | `--listing <dir>` |
| `store/listing/tracked-keywords.json`           | a store code to the keywords tracked in it                  | `--listing <dir>` |
| `store/shots/<locale>/`                         | the Store shots: `<NN>-<slug>.png`, `duo/`, `universal.png` | `--shots <dir>`   |
| `store/pricing/prices.json`                     | the base price, the rule's numbers, each price by hand      | `--prices <file>` |
| `eas.json`                                      | `submit.production.ios.ascAppId`, the app's id              | `--app <id>`      |

`--app` is the numeric App Store Connect id and wins over `eas.json`. With neither, the command
refuses and says to pass `--app`. The Listing files are `asc`'s own format; a field a file lacks is
not written yet and breaks no rule.

### `asc`

`asc` stays a binary the developer installs: `brew install asc`. Every command requires version
5.14.1, pinned because `asc` 5.0.0 removed whole command trees, and refuses any other version
before it reads the store. A reply of an unexpected shape fails the run.

### `bascripts store listing`

`bascripts store listing [--check | --confirm | --pull | --stats | --offline] [--listing <dir>] [--app <id>]`
holds `store/listing/` to its rules, then compares it with the editable version in App Store
Connect.

A Blocked term holds the name, the subtitle, the keywords, the promotional text, the description
and what's new. A term ends in `$` to match a whole word only. A term that opens with `indexed:`,
such as `indexed: avery`, holds only the fields the App Store's search indexes: the name, the
subtitle and the keywords. The description may then name it, as a "Not affiliated with or endorsed
by" line must (Guidelines 2.3.7 and 5.2.1).

- **No flag.** The offline rules (Blocked terms, the name opening with the brand, Apple's field
  limits, the same locales everywhere, one version directory, the tracked keywords), then
  `asc metadata validate`, then the plan: every field that differs.
- **`--check`.** The same, and exit 1 on any finding, drift or refusal.
- **`--confirm`.** Stops on any finding or refusal, asks `[y/N]`, then applies the plan to the
  editable version, never with `--allow-deletes`.
- **`--pull`.** Writes the editable version's fields into the Listing files, one field per line.
  It refuses over uncommitted edits in `app-info/` and `version/`.
- **`--stats`.** Prints, offline, the limit each field uses, the words a locale repeats in its name,
  subtitle and keywords, and the keyword fields two locales share.
- **`--offline`.** Only the offline rules, no `asc metadata validate`: exit 1 on any finding.

Zero or several editable versions is a refusal, and so is a locale only App Store Connect holds: the
command never deletes one.

### `bascripts store shots`

`bascripts store shots [--check | --confirm | --offline] [--shots <dir>] [--listing <dir>] [--app <id>]` holds
the Store shot files to their rules, then compares them with the editable version's screenshot sets
in App Store Connect. A shot uploads once to the App Asset Library under its name and a hash of its
bytes, so a drift is a difference of names. The locales come from `store/listing/listing.json`.
An apply deletes placements, creates the missing ones and orders each set; it never deletes or
archives a library image.

The rules: one to ten 6.9" `<NN>-<slug>.png` per locale, optionally `duo/` and `universal.png`, each
a PNG at its size, the same file names in every locale. A `duo/` folder holds the iPhone Duo shots
in one orientation, landscape 2853 × 2007 or portrait 2007 × 2853, the same in every locale; both
sizes go in one placement group, as `asc asset-library specs` lists them. `--offline` runs these rules alone.
`store shots-export` renders them.

### `bascripts store pricing`

`bascripts store pricing [--check | --confirm | --offline] [--prices <file>] [--app <id>]` pushes
`store/pricing/prices.json` to App Store Connect as a price schedule. The file holds `base` (a
territory and its price), `territories` (a price by hand per territory) and the rule's numbers
`priceLevels`. The schedule is the app's, unless the file names `inAppPurchase`, an in-app
purchase's numeric App Store Connect id: then it is that in-app purchase's, and the app's id plays
no part. A free app that sells a Non-Consumable lifetime licence keeps the licence's prices this
way, and the app's own price stays free. Only the prices by hand reach the store; every other territory keeps Apple's
equalized price. A price with no price point at that amount is a refusal. `--confirm` replaces the
whole schedule, so it writes every price by hand, from today. Each `asc` request gets 120 s
unless `ASC_TIMEOUT` says otherwise, because a page of price points can take longer than `asc`'s
default. `--offline` checks the shape of the file, and for an offer
[its tie](#an-offer-and-its-full-price). `store price-levels` derives its numbers.

### `bascripts store price-levels`

`bascripts store price-levels [--write] [--prices <file>] [--rule <file>] [--app <id>]` prices each
territory by its price level. It reads the World Bank's price levels and income groups of the
editions `priceLevels.years` pins (through Our World in Data) and Apple's equalized prices and price
points (through `asc`). It prints how the rule's prices differ from `store/pricing/prices.json`;
`--write` writes them there, the anchor's price kept. The prices are the app's, or the in-app
purchase's when the file names `inAppPurchase`. A file with `fullPrice` is an offer, held to
[its full price](#an-offer-and-its-full-price). `bascripts store pricing` then prints the plan.

The app sets the numbers, all in `prices.json`. The Tool holds no default for any of them:

| field                   | what the app sets                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `base`                  | the base territory and its price, which Apple equalizes into every other territory |
| `priceLevels.anchor`    | the territory every price level is read against, such as `POL`                     |
| `territories.<anchor>`  | the anchor's price, set by hand                                                    |
| `priceLevels.floor`     | the lowest factor on Apple's price, such as `0.3`                                  |
| `priceLevels.keepAbove` | a factor at or above it is left to Apple, such as `0.9`                            |
| `priceLevels.windows`   | the distances from the target searched in order, such as `[0.08, 0.15]`            |
| `priceLevels.years`     | the editions of the price levels (`level`) and the income groups (`income`)        |

The anchor's discount is its price over Apple's equalized price there. The Tool's rule then decides
each territory but the anchor and the base:

- A high-income territory keeps Apple's equalized price.
- So does a territory either series lacks, and the command names it.
- Any other gets a factor: its price level over the anchor's, times the anchor's discount, kept
  between `floor` and 1. A factor of `keepAbove` or more keeps Apple's price.
- The target is Apple's price times the factor. It snaps to a price point written as the territory
  writes prices: the unit and last digit most of its price points from half to twice the target
  share, Apple's equalized price counted with them.
- The first of the `windows` that holds such a point wins: the plainest one in it (₹199 before
  ₹149, then one unit finer, then a round price), the nearer of two as plain. With none in any
  window, the nearest price point wins.

An app with another policy passes its own module, `scripts/store/pricing/rule.ts` or the file
`--rule` names, which wins over that path. It replaces the Tool's rule as a whole, and exports three
pure functions:

| export                                      | gives                                                                             |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| `verdictOf(economy, anchor, numbers)`       | a `Verdict`: `priced` with its factor, `high-income`, `near-apple` or `no-data`   |
| `territoryStyle(equalized, ladder, target)` | the `Style` a territory writes prices in, from Apple's price and its price points |
| `snap({ target, style }, ladder, windows)`  | the price point, in cents, the target snaps to                                    |

A module without them is a refusal, and so is a `--rule` file that is missing. The command prints
which rule priced. It needs the network for the World Bank and Our World in Data, and `asc` at
`ASC_VERSION`.

### An offer and its full price

An app that sells one thing at a full price and at a cheaper offer keeps a prices file for each, and
the offer's file names the full price's:

```json
{
  "inAppPurchase": "1234567890",
  "fullPrice": { "file": "store/pricing/prices.json", "minimumDiscount": 0.2 }
}
```

`file` is the full price's prices file, from the app's root, and `minimumDiscount` the share the
offer is at least under it, above 0 and under 1. The rest of the file is that of any prices file.
The full price's file does not name the offer, and a file with no `fullPrice` is tied to nothing.

- **The check.** `store pricing --offline --prices store/pricing/offer.json` fails on a price set by
  hand, the base territory's included, that is under the full price by less than
  `minimumDiscount`, and on a territory only one of the two files sets. It also fails when the two
  files carry different `priceLevels`, when either names no `inAppPurchase`, and when both name the
  same one. `--check` counts the same findings and `--confirm` applies nothing while there is one.
  The app's Gate runs it beside the full price's:

  ```json
  {
    "scripts": {
      "pricing:check": "bascripts store pricing --offline && bascripts store pricing --offline --prices store/pricing/offer.json"
    }
  }
  ```

- **The derivation.** `store price-levels --prices store/pricing/offer.json` reads the full price's
  file as it stands, so write the full price first. The offer sets the territories that file sets:
  one the rule leaves to Apple gets Apple's price by hand, and one only the rule would price for the
  offer keeps Apple's, as the full price does. An offer too near the full price is lowered to a
  price point under it, which the rule's `territoryStyle` and `snap` pick from the points that keep
  the discount. A territory with no such point is a refusal. The anchor's and the base territory's
  prices never move: the command names one that is too near, or that the full price's file does
  not set, for you to change. It never writes the full price's file.

### `bascripts store discounts`

`bascripts store discounts [--prices <file>] [--app <id>]` prints a Markdown table of the full price,
the offer and the discount in every territory, for [an offer's file](#an-offer-and-its-full-price),
both Apple's equalized price where a file sets none. Then it names each territory under
`minimumDiscount`, those left to Apple included. It reads the store and writes nothing, so it exits
0 whatever it prints. A file with no `fullPrice` is a refusal.

### `bascripts store shots-export`

`bascripts store shots-export` renders every Store shot of the app's Board, `store/Shots.dc.html`
under `docs/design/boards/`, in Chrome into `store/shots/<locale>/`: the 6.9" and iPhone Duo
screenshots (in the orientation the Board draws them) at 3x and the universal asset at 2x. The locales come from `store/listing/listing.json`.
It runs on macOS, where SF Pro resolves, under the pinned Playwright, and takes no flag:

```sh
pnpm dlx playwright@1.65.1 install chromium-headless-shell
pnpm --package=playwright@1.65.1 dlx bascripts store shots-export
```

It refuses before it writes when the Canvas runtime cache in `.cache/canvas/` is missing, a Board is
not the one the Canvas lists, a Board throws, a shot is not the size App Store Connect takes or the
Board's Store shots do not hold (`shotFiles`). The new set replaces `store/shots/` in one rename.

It names no font. A Board drawn in system fonts loads none, so the export needs no network. A Board
that links a Google Fonts stylesheet must load every face it declares: a face that fails or errors is
a refusal, and a stylesheet that names a font kit in place of the family's static files is asked
again, then refused.

#### The runtime cache

A Board loads `./support.js`, the runtime of the Canvas's artifact type, which the app's repository
does not copy. The export takes it, and the list of the Canvas's files, from `.cache/canvas/`, which
stays out of git. Fill it with the artifact file tools on the Canvas the app's
`docs/design/README.md` names:

1. `list_files`: save its reply as `.cache/canvas/files.json`.
2. `read_file` with `paths: ["artifact-type/dc-runtime.js"]`: copy the file it saves to
   `.cache/canvas/artifact-type/dc-runtime.js`.

The reply lists the Canvas's own files under `files`, each with its `sha256`, and the artifact type's
larger files, the runtime among them, in the string `of_type_paths_and_bytes`, one `<path> <bytes>` a
line. The export holds the runtime to that byte count, the one fact the reply gives about it, or to
its `sha256` in a reply that lists it under `files`.

Save `list_files` again after every import or publish of the Board. The Canvas, not the cache, is
what the Board must equal.

### `bascripts store status`

`bascripts store status [--listing <dir>] [--app <id>]` prints what the editable version in App Store
Connect still misses before it can go to App Review, and exits 1 while something is missing, 0 once
nothing is. It only reads: it has no flag that writes, and it runs `asc` with `ASC_READ_ONLY=1`,
which refuses every request that would change App Store Connect.

| what                                                                                                                                                                              | read from                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| the version and its build, the listing of each locale, the price, the in-app purchases and subscriptions, the age rating, the review details, the privacy policy URL and the rest | `asc validate`                                                                                                   |
| the screenshots: every locale of the version needs a 6.9" one                                                                                                                     | each localization's placements, as `store shots` reads them; `asc validate` only asks the primary locale for one |
| a locale of `store/listing/listing.json` the version has no page for                                                                                                              | the version's localizations; an app with no such file is not checked for this                                    |

Every error of `asc validate` is missing, and so are the warnings App Review does not pass an app
without: an empty or malformed privacy policy URL, no Terms of Use link in the description of an app
with subscriptions, an empty "what's new" (not on a first release), no app info localization, an
in-app purchase or a subscription that still needs work, and what a subscription with metadata
missing lacks. It counts the other warnings in one line, with the `asc validate` command that lists
them.

What `asc` cannot read is listed to check by hand, never as done, and does not change the exit code:

- the App Privacy answers, the agreements and the iPad screenshots, on every run;
- each check `asc` could not verify, such as a price the API key may not read;
- an in-app purchase or a subscription in `READY_TO_SUBMIT`, which the version's submission has to
  hold.

```text
store status — App Store Connect's 1.0.0 still misses:
  no build attached to app store version
  de-DE · description — description is required
  pl · screenshots — no 6.9" screenshots are placed
store status — check by hand, asc cannot read these:
  App Privacy: the answers are published, https://appstoreconnect.apple.com/apps/1000000001/appPrivacy
  agreements: the Paid Apps agreement, tax and banking are active, if the app sells anything
  iPad screenshots, if the build runs on iPad
store status — 3 item(s) missing from 1.0.0
```

No editable version, or more than one, ends the run, as in `store listing`.

## `@byarcadia-app/scripts/store`

An app that derives its prices itself reads the store through the modules `bascripts store pricing`,
`store price-levels` and `store shots-export` are built on, so the app and the commands cannot drift on the pinned
`asc` version, on how a price ladder is read, on the shape of `prices.json` or on what a Store shot
must be.

```ts
import { appIdOf, ascWith, readLadder, spawnAsc } from "@byarcadia-app/scripts/store";
```

| export                                                                                                                         | what it does                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `ascWith(run)`, `spawnAsc`, `ASC_VERSION`                                                                                      | `asc` through a runner: `spawnAsc` is the one on `PATH`, and `.requirePinned()` ends the run on any version but `ASC_VERSION` |
| `Asc`, `Runner`, `Exit`, `AscError`                                                                                            | the type of that `asc`, of its runner and of how a call ended, and the error a failed call throws                             |
| `readLadder(asc, priced, territory)`                                                                                           | a territory's price points, cheapest first, as `Point[]`                                                                      |
| `Priced`                                                                                                                       | what a schedule prices: `{ app }` or `{ inAppPurchase }`, each its App Store Connect id                                       |
| `pointAt(ladder, territory, price)`                                                                                            | the price point of a price in that ladder, or a `Refusal`                                                                     |
| `readEqualized(asc, point, priced?)`                                                                                           | Apple's equalized prices of a price point, in cents, by territory; an in-app purchase's point takes `priced`                  |
| `allowSlowPages()`                                                                                                             | gives each `asc` request 120 s unless `ASC_TIMEOUT` is set                                                                    |
| `appIdOf(app, root)`                                                                                                           | the app's id from `app`, else `eas.json` under `root`                                                                         |
| `Refusal`, `runScript(name, main)`, `shownPath`                                                                                | the error that ends a run, the entry point that prints it and exits 1, and a path as a person reads it                        |
| `repositoryRoot(cwd)`                                                                                                          | the git top level of `cwd`                                                                                                    |
| `PRICES`, `pricesSchema`, `Prices`                                                                                             | the path of `prices.json` under the root, its zod schema and the type it parses to                                            |
| `loadPrices(path, root)`                                                                                                       | the file's prices, or each finding that breaks its shape: `{ prices }` or `{ findings }`                                      |
| `requirePrices(path, root)`                                                                                                    | the file's prices, or a `Refusal` naming each finding                                                                         |
| `writePrices(path, prices)`                                                                                                    | writes the file with its territories in alphabetical order, the order `loadPrices` holds it to                                |
| `toCents(amount)`                                                                                                              | a decimal price such as `19.99` as whole cents                                                                                |
| `SHOT_SIZE`, `DUO_SIZE`, `DUO_LANDSCAPE_SIZE`, `UNIVERSAL_SIZE`, `Size`                                                        | the size of the 6.9" shots, of the portrait and landscape iPhone Duo shots and of the universal creative asset                |
| `DUO_DIR`, `UNIVERSAL`                                                                                                         | a locale's folder of Duo shots and its universal asset's file name                                                            |
| `pngProblems(bytes, size?)`                                                                                                    | what keeps `bytes` from being a Store shot at `size` (6.9" by default), empty when it is one                                  |
| `sha256Of(bytes)`                                                                                                              | the hex SHA-256 of `bytes`, the hash a shot's upload name carries                                                             |
| `readEconomies(years)`, `economiesOf`, `economyOf`, `valuesOf`, `parseCsv`, `LEVELS`, `INCOMES`                                | the World Bank's price levels and income groups as `Economy` by territory, and the readers they are made of                   |
| `derive(prices, equalized, readers)`, `differences(current, next)`                                                             | the prices `readers.rule` sets over Apple's equalized prices, and the lines that say how two sets differ                      |
| `Rule`, `RuleNumbers`, `Economy`, `Verdict`, `Style`, `loadRule(path, root)`, `RULE`                                           | a price-level rule and its types, the loader of an app's module and that module's path                                        |
| `shotFiles`, `sizeOf`, `canvasPathOf`, `parseManifest`, `boardDrift`, `previewWidthOf`, `loadsGoogleFonts`, `loadsStaticFonts` | the export's pure rules, for an app to test a Board against                                                                   |

The thresholds and the anchor are the app's. The Tool's own rule is not exported: `store price-levels`
runs it.

## `@byarcadia-app/scripts/store/testing`

An app's tests of its own store scripts run on an `asc` answered by hand, so they never need the
real one.

```ts
import { exited, fakeAsc } from "@byarcadia-app/scripts/store/testing";

const { asc, calls } = fakeAsc((call) => (call.startsWith("apps list") ? { data: [] } : undefined));
```

| export                | what it does                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `fakeAsc(answer)`     | `{ asc, calls }`: an `Asc` whose `answer(call, { args, cwd })` gives a JSON reply or an `exited`; `undefined` is exit 64 |
| `exited(status, ...)` | how a call ended, typed whole: for a failure, or a reply that is not JSON                                                |
| `flagOf(args, name)`  | the value after `name` in `args`, as `asc` reads a flag                                                                  |
| `Call`                | one call of the fake: its `args` and the `cwd` it runs in                                                                |

`--version` answers by itself with `ASC_VERSION`, so `asc.requirePinned()` passes, and `calls` logs
every call as one line.

## `@byarcadia-app/scripts/privacy-promises`

The same phrases for texts the command does not read, such as those of an app's site:

```ts
import { readFileSync } from "node:fs";

import { privacyPromises, textsOfMarkdown } from "@byarcadia-app/scripts/privacy-promises";
import { expect, it } from "vitest";

it("promises only what the app itself does", () => {
  const policy = textsOfMarkdown(readFileSync("src/legal/de/privacy.md", "utf8"));
  expect(policy.flatMap(({ text }) => privacyPromises(text, "de"))).toEqual([]);
});
```

| export                             | what it does                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `privacyPromises(text, language?)` | each sentence of `text` no app can hold, as a `PrivacyPromise`: `sentence`, `claim`, `language` and `holds`; every language without one |
| `textsOf(value)`                   | every string of a dictionary or a parsed JSON file, as a `Text`: its dotted `key` and its `text`                                        |
| `textsOfMarkdown(markdown)`        | every paragraph, heading, list item and table cell, its wrapped lines joined, with its heading as `key` and its `line`                  |
| `LANGUAGES`, `Language`            | the languages the phrases are written in                                                                                                |
| `Claim`                            | what a promise says: `stays` on the phone, never `leaves` it, who `gets` the data, what a `report` holds                                |
| `Values`                           | what `textsOf` reads                                                                                                                    |

## What it leaves to the app

- **The CLIs.** The app installs `agent-device`, `skills`, `uniwind` and `expo-router`, and the
  machine has `claude`, `asc` and Xcode. The command pins none of them but `asc`, to its version.
- **The store data.** The app writes `store/`, the price-level rule's numbers included. The schema,
  the readers, the checks, the commands and the rule come from the Tool. A rule of the app's own, in
  `scripts/store/pricing/rule.ts`, is for an app with another policy.
- **Which servers.** The list is the stack's. An app that registers a server of its own runs
  `claude mcp add` for it.
- **Running it.** It is a command, not a hook: the app's `prepare` script decides when to sync the
  skills and a CI step when to write the types.

## Versions

It runs on Node 24. It was written against `expo-router` 58.0.32 and `uniwind` 1.14.0, as Daylight
Arc ran them at `41af109`. It reads `expo-router/internal/testing`, `expo-router/_ctx-shared` and
`@expo/router-server/build/typed-routes/generate`, which are internal modules, so a major version of
`expo-router` can move them.

`simulator` was written against `agent-device` 0.21.46 and runs with 0.21.48, whose commands that
refuse `--udid` it holds as a list. A later version's new command of that kind gets the flag and is
refused. 0.22 takes `replay` and `test` out of `agent-device` into the plugin
`@agent-device/replay`, which `agent-device plugins add` installs on the machine, outside the app's
lockfile.
