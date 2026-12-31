# Sign a widget extension

Part of step 4 of the `byarcadia-app-app-setup` skill.

With `--widgets` or `--live-activity`, the app holds a second target, `ExpoWidgetsTarget`, which needs
an App ID and a provisioning profile of its own, and an app group it shares with the app. No one
creates them by hand: `app.config.ts` declares the target, and `eas build` makes
[the credentials of an extension](https://docs.expo.dev/build-reference/app-extensions/) and
[registers the app group](https://docs.expo.dev/build-reference/ios-capabilities/#capability-identifiers).
The dev does two things:

- For the first build of each variant for a device, they run
  `pnpm dlx eas-cli build --platform ios --profile <profile>` in their own terminal, sign in to their
  Apple Developer account and say yes to the credentials of both targets. An App Store Connect API key
  cannot register an app group, so a build with `--non-interactive`, or in CI, comes after that one.
- If a build fails because a provisioning profile lacks the App Groups capability, they run it again
  signed in to Apple. The capability belongs to both App IDs, `<id>` and `<id>.ExpoWidgetsTarget`,
  with the group `group.<id>`, where `<id>` is the variant's bundle id.

A simulator build needs none of it.
