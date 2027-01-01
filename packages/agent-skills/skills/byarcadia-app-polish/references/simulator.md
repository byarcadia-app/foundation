# The simulator in a pass

Part of the `byarcadia-app-polish` skill. `sim` stands for `pnpm exec bascripts simulator`.

## The development client

Its own chrome is not in the store build.

- **The Tools button** lies over the top right corner, where many apps have a button. Hide it, again
  after each `sim settings clear-app-state`:

  ```sh
  xcrun simctl spawn <udid> defaults write <bundle id> EXDevMenuShowFloatingActionButton -bool false
  ```

- **The red error screen** of a development build covers the app's own:
  `sim react-native dismiss-overlay` removes it.

## Open, scroll and look close

- **"Open in …?"** can hold back the first launch on a new simulator, or a link. Answer it with
  `sim alert accept`, since `press` cannot reach it. After a first launch, open the app again.
- **A screen by its link**: `sim open <bundle id> "<scheme>:///<route>"`.
- **Where `sim scroll bottom` answers that nothing moved**, drag with `sim swipe <x1> <y1> <x2> <y2>`
  before you call it a defect.
- **One element close**, when you doubt whether its letters are cut:
  `sim screenshot <file> --pixel-density 3 --crop-on 'id="…"'`.

## Links

- **A Release build**, from the app's folder, which takes the place of the development build and keeps
  its data: `SENTRY_DISABLE_AUTO_UPLOAD=true pnpm ios --no-bundler --configuration Release --device <udid>`.
- **With the app open**: `xcrun simctl openurl <udid> "<scheme>://<route>"`, which comes from outside as
  a person's link does. Answer "Open in …?" before you send the next one: links wait behind it.
- **With the app closed**: `xcrun simctl terminate <udid> <bundle id>` first.

## Screen States

- **No permission**: `sim settings permission deny <name>`, or `sim alert dismiss` for notifications,
  which that setting does not reach.
- **Offline**: the simulator's Wi-Fi setting changes only its status bar, so it does not
  bring the state.

## iPhone Duo

- **A screenshot taken right after a fold** can be black, of the panel that went dark. Run
  `sim wait stable` first, and check the size: 466 × 678 folded, 669 × 951 open, either way round.
- **When a tap fails with `the display size could not be read`**, shut that simulator down and boot it
  again.
