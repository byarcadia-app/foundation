# Ready motions

Part of the `byarcadia-app-ui` skill. Read it to add an entrance, a loop for work in progress or a success motion to a view.

## Ready motions

Three wrappers that move any view. Each follows Reduce Motion, live.

| wrapper          | when to use it                                              | what it does                                | under Reduce Motion  |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------- | -------------------- |
| `EntranceMotion` | content appears that was not there, such as a drawing       | fades in and rises 8 pt on the 0.4 s spring | fades in over 200 ms |
| `WorkingMotion`  | the app is working and the person waits                     | swells by 4 % and back, 1.8 s a breath      | stands still         |
| `SuccessMotion`  | the person has finished something, such as a save or a goal | pops from 60 % with one bounce and fades in | fades in over 200 ms |

```tsx
import { IconSymbol, SuccessMotion } from "@byarcadia-app/ui";

<SuccessMotion className="self-center">
  <IconSymbol name="checkmark.circle.fill" size={64} />
</SuccessMotion>;
```

Each takes `children`, and optionally `className` and `testID` for the view it wraps them in. That
view is a box of its own in the layout: pass a `className`, such as `flex-1`, when the child filled
its parent.

- `EntranceMotion` and `SuccessMotion` play once, as they mount. Give one a new `key` to play it again.
- `WorkingMotion` loops while it is mounted, so mount it for as long as the work goes on, and it
  stops once its view unmounts. A screen with another one pushed over it stays mounted, and its loop
  goes on.
- `EntranceMotion` and `SuccessMotion` start at opacity 0, which keeps Liquid Glass from rendering:
  wrap no `IconButton`, `CapsuleButton` or `GlassChromeDisc` in them
  ([Buttons and icons](buttons-and-icons.md#iconbutton)).
- `SuccessMotion` plays no haptic. Call the app's `haptics.success()` beside it where the design
  has one.
- They need no `UiProvider`. A setting changed after launch reaches Reanimated through
  [`ReduceMotionBridge`](accessibility.md#reducemotionbridge), which `UiProviders` renders.
- Keep a motion for a moment that means something: a screen where everything enters, or two loops at
  once, says nothing.
