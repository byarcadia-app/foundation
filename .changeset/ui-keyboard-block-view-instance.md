---
"@byarcadia-app/ui": minor
---

**Breaking:** `ScreenLayout`'s `keyboardBlock` takes a `RefObject<ViewInstance | null>`. On React Native 0.88 `View` is a function component, so a ref to its host view is typed `ViewInstance`:

```diff
- import type { View } from "react-native";
- const block = useRef<View>(null);
+ import type { ViewInstance } from "react-native";
+ const block = useRef<ViewInstance>(null);
```
