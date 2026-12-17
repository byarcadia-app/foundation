---
"@byarcadia-app/ui": minor
---

**Breaking:** the `react-native-gesture-handler` peer drops 2.x. `SwipePager` builds on its hook API, which 2.x lacks, and Expo SDK 58 bundles 3.x. An app on 2.x moves to 3.x with `pnpm expo install react-native-gesture-handler`.

```diff
- "react-native-gesture-handler": "^2.28.0 || ^3.0.0"
+ "react-native-gesture-handler": "^3.0.0"
```

`SwipePager` renders pages that follow the finger, past a rubber band at either end, and settle with the 0.4 s spring, a slight bounce after a flick. Under Reduce Motion a 40 pt swipe or a flick changes the page with a 200 ms cross-fade, and nothing springs. `claims` keeps a touch that starts on one of the app's views, such as a slider, from turning the page. A throw from `onPageChange` reaches `onError` as `"ui.swipePager.pageChange"`, a new `UiOperation` tag.
