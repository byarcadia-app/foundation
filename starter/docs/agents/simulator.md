# Simulator

An agent drives the app on an iOS simulator with `pnpm exec bascripts simulator <arguments>`. It runs the app's `agent-device`, the one simulator driver ([foundation ADR 0019](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0019-agent-device-is-the-only-simulator-driver.md)), on the simulator of the worktree you work in. Call `agent-device` no other way, and add no second driver.

## The simulator of the worktree

Each worktree has its own, listed in `dw-sdlc-simulators` in its git directory, so two sessions never drive the same one. The Sweep of dw-sdlc deletes what the file lists once the worktree goes. Create one once, record it, and boot it:

```sh
udid=$(xcrun simctl create "$(basename "$PWD")" "iPhone 18 Pro") && echo "$udid" >> "$(git rev-parse --git-path dw-sdlc-simulators)"
xcrun simctl bootstatus "$udid" -b
```

The `&&` keeps a failed `create` out of the file: it prints its error where the udid would be.

Make a second simulator with `create` too, never with `simctl clone` of one that has the app on it: both then run the app from one container and write to one database.

iPhone Duo has an iOS runtime of its own and refuses the others. Create it as above, with `"iPhone Duo"` and no runtime named, and `simctl` picks that one. Once the file lists two simulators, each command takes `--udid <udid>`.

## Open the app

```sh
pnpm ios --no-bundler --device <udid>   # builds the development variant and installs it
pnpm start                              # Metro, in the background
pnpm exec bascripts simulator open com.byarcadia.starter.dev --relaunch --metro-port 8081
```

`--metro-port` hands the development client Metro's address and keeps its dev menu closed: without it the client shows its list of servers, or reopens the last one with the menu over the app. With Metro of another worktree on 8081, run `pnpm start --port <port>` and give `open` that port. A change of JavaScript needs no new build; a change of a native dependency or of `app.config.ts` does.

The first `open` on a new simulator can fail with `has not completed the launch URL`: iOS is asking "Open in …?". Answer it with `pnpm exec bascripts simulator alert accept`, and run `open` again; `press` cannot reach the prompt.

The development client draws a Tools button over the top right corner, where it takes the taps of a button of the app. The store build has none. Hide it, and again after each `settings clear-app-state`, which brings it back:

```sh
xcrun simctl spawn <udid> defaults write com.byarcadia.starter.dev EXDevMenuShowFloatingActionButton -bool false
```

`agent-device` runs one daemon for the machine, and a daemon of another version refuses the call with `The running daemon cannot serve this client`. Other sessions drive through it, so leave it running: put `AGENT_DEVICE_STATE_DIR="$HOME/.agent-device-<worktree>"` ahead of each command, which gives this worktree a daemon of its own.

## Where a screen is tightest

On the smallest iPhone that runs the lowest iOS of the app, `ios.deploymentTarget` of `app.config.ts`, on any installed runtime. Make one beside the worktree's own, as [above](#the-simulator-of-the-worktree), with `"iPhone SE (3rd generation)"`, then:

```sh
pnpm ios --no-bundler --device <udid>
pnpm exec bascripts simulator settings locale <the longest language> --udid <udid>
pnpm exec bascripts simulator settings text-size accessibility-extra-extra-extra-large --udid <udid>
pnpm exec bascripts simulator open com.byarcadia.starter.dev --relaunch --metro-port 8081 --udid <udid>
```

The app reads both settings as it starts. Put them back after the look, since the simulator keeps them: `settings locale reset` and `settings text-size large`.

## Drive it

```sh
pnpm exec bascripts simulator snapshot -i            # what is on screen, each element with a ref
pnpm exec bascripts simulator press @e3 --settle     # acts, waits and prints what changed
pnpm exec bascripts simulator wait text "Settings"   # fails when it does not show
pnpm exec bascripts simulator screenshot shot.png
pnpm exec bascripts simulator close
```

`pnpm exec bascripts simulator help workflow` prints the whole loop. `open <bundle id> --save-script=flow.ad` records the steps up to `close`, and `replay flow.ad` runs them again.

A step `agent-device` cannot do, such as a print on paper, is a numbered step by hand in the doc of that flow.
