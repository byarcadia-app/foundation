---
"@byarcadia-app/ui": minor
---

Add `ScrollHeader`, the header of a floating `ScreenLayout`. It has a blur band that fades in as content scrolls under it, a hairline at its foot, and a title that arrives with the band and may take a tap. A `plain` `IconButton` may stand on the band. `UiProvider` takes the app's `expo-blur` module as an optional `blur`, which only `ScrollHeader` reads. The Package declares `react-native-worklets` (`>=0.5.0`) a peer, which an app on Reanimated 4 already installs, so the change breaks no app.
