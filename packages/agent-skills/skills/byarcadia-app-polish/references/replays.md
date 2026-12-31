# Replays of the critical paths

A replay is a `.ad` script `agent-device` records while you drive the app and runs again step by
step, with no model. `sim` stands for `pnpm exec bascripts simulator`, with `--udid <udid>` once the
worktree has two simulators.

## Which paths

About four, one file each in the app's `flows/`:

| file             | the path                                                       | it ends on                        |
| ---------------- | -------------------------------------------------------------- | --------------------------------- |
| `first-start.ad` | a fresh install, through the introduction, to the first screen | the first screen                  |
| `main-task.ad`   | the one thing the app is for, once, with its result on screen  | the result                        |
| `purchase.ad`    | the paywall, a purchase, then a restore                        | what the app says after a restore |
| `settings.ad`    | Settings, and each screen it opens                             | Settings again                    |

A path the app does not have, such as a purchase in a free app, has no replay. More than these cost
more to keep than they find: a screen that is no critical path is looked at in the pass.

## When they run

- before a store build, as a step of the pass;
- after a larger bump of `@byarcadia-app/ui` or Expo.

They run on the dev's machine, never in CI, where a simulator is slow and fails for reasons of its own.

**An app that does not use its replays at its next release deletes them.** So that this can be judged,
each run before a store build writes the app's version, the date and the result to `flows/README.md`.
When a release has gone out since and that file does not name it, delete `flows/`, say so in the answer,
and record nothing new unless the dev asks.

## Record one

Read `sim help scripting` first. Metro runs, and the app is the development build.

1. Bring the app to where the path starts. For the first start that is a fresh install:
   `sim settings clear-app-state <bundle id>` and `sim settings reset-keychain clear`, since the first
   leaves the keychain alone. The first also brings the Tools button back: hide it again, by
   [`simulator.md`](simulator.md#the-development-client).
2. Drive the path once without recording, to learn its steps.
3. Record it, one step at a time, and stop at the first that fails:

   ```sh
   sim open <bundle id> --relaunch --metro-port 8081 --save-script=flows/main-task.ad --force
   sim wait 'id="add-plant"' 20000
   sim press 'id="add-plant"' --settle
   sim wait stable
   sim fill 'id="plant-name"' "Monstera"
   sim wait stable 1500 10000
   sim press 'id="save-plant"' --settle
   sim wait stable
   sim wait 'label="Monstera"' 5000
   sim close
   ```

4. Read the file, and run it three times. One that fails once in three is not done.

What makes a replay hold:

- **Each press is followed by `wait stable`.** `--settle` is not written into the script, so without the
  wait the replay taps a sheet that is still moving. After `fill` the keyboard needs the longer quiet
  time above, or the next press lands on a key.
- **Steps go by `id`**, the element's `testID`, so the replay holds in every language. Add a missing
  `testID` to the app: that, and `flows/`, is all this step changes in it. Where a label is all there is, such as in an iOS alert, write
  `role=button label="…"`, and run the replay in the language it was recorded in.
- **It ends on a `wait` for the result**, which is what makes it fail when the path breaks.
- **No screenshot while recording**: it lands in the script with the path of your machine.
- **Each file starts from a state it can meet again.** The four run in the order of the table: the
  first start from a wiped app, each other one after it.

## The purchase

It is recorded and run against RevenueCat's Test Store alone: check before each run that the
development build's RevenueCat key opens with `test_`. Its dialog has buttons for a purchase that
succeeds, fails or is cancelled, and charges nothing. With any other key do not press Buy: say in the
answer that the purchase was not replayed, and why.

## Run them

On the smallest iPhone, in the language they were recorded in, at the default text size:

```sh
sim close   # your own session holds the simulator; with none open it answers SESSION_NOT_FOUND
sim settings clear-app-state <bundle id>
sim settings reset-keychain clear
```

The wiped app shows the Tools button again: hide it by
[`simulator.md`](simulator.md#the-development-client) before you go on.

```sh
sim test flows/first-start.ad flows/main-task.ad flows/purchase.ad flows/settings.ad --artifacts-dir <a folder outside the repository>
```

Leave the simulator alone until the summary line. The four take about a minute.

- **The Metro port** is the number in the `open` line of each file, and neither a flag nor a variable
  changes it. Record on 8081. When another worktree holds 8081, run copies of the files in a folder
  outside the repository, with your port in that line.
- **A failure names the step** and the elements on the screen. Start with the first file that failed:
  a first start that breaks takes the others with it. Look at the app at that step before you
  touch the script: when a person could not go on either, it is a defect of the app. When the screen
  changed on purpose, record the path again.
- **A busy machine fails a replay too.** `runner-start` or `still finishing a previous command` in the
  message is the machine, not the app: look at `uptime`, wait until the load falls, and run it again.
