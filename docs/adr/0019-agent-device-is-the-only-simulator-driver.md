---
status: accepted
---

# agent-device is a Consumer App's only simulator driver

An agent drives a Consumer App's iOS simulator with agent-device alone, an exact-pinned devDependency, through `pnpm exec bascripts simulator`. No second driver, such as AXe, is installed or written into a doc.

## Why

- **One driver, one loop.** Every proof follows one loop of `open`, `snapshot -i`, an action with `--settle`, a check and `close`. Two drivers give two ways to tap, two sets of points, and a doc that has to say which one to use.
- **Parallel Workers.** A session is scoped to its worktree, and an `open` claims its simulator, so a Worker never drives another Worker's device.
- **It reads the app, not only the screen.** It taps by ref, id or label before a point, opens a deep link, reads the app's logs and waits for a text, so a step can fail on its own.
- **Replay.** `open --save-script` records a flow as a `.ad` script and `replay` runs it again, so a Scenario is a file, not a page of steps.
- **It ships in the repository.** It installs from npm with the rest, past the seven-day wait, under the MIT licence. AXe installs by hand into `~/.local/bin`, outside the lockfile.

## Considered options

- **AXe.** It taps and swipes by point and label with no window, and it has no session, claim, deep link, log or replay.
- **AXe and agent-device side by side.** Each flow would pick a driver, and the docs would carry both.
- **A Maestro flow for every screen.** It costs upkeep for screens that change often; a Scenario is written on request instead.

## Consequences

- A flow agent-device cannot do, such as a print on paper, is a numbered "by hand" step in the app's doc, not a second driver.
- An agent-device release that changes a command is a bump of the devDependency and a rerun of the app's simulator doc on a booted simulator.
