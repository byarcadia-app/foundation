# Dynamic Type and springs

Part of the `byarcadia-app-ui` skill. Read it to lay a row out differently at the accessibility text sizes, or to move something by a spring.

<!-- README.md#dynamic-type -->

## Dynamic Type

Two hooks for a screen that lays out differently at the accessibility text sizes. The Package holds
no text and no layout: each screen decides what to stack.

### useIsAx

`useIsAx()` returns whether Dynamic Type is at one of the AX sizes, a font scale of 1.5 or more. iOS
reports the largest size before them, xxxLarge, as about 1.35. It reads `useWindowDimensions()`, so
it renders again when the person changes the size.

### useStacked

`useStacked(values, isAx)` says whether a group of values, such as the time and the label of a row,
takes its stacked layout. It is `true` at the AX sizes, and when a value does not fit on one line in
the tight layout.

```tsx
import { useIsAx, useStacked } from "@byarcadia-app/ui";
import { useLayoutEffect, useRef } from "react";
import { Text, View } from "react-native";

function SunRow({ title, rise }: { title: string; rise: string }) {
  const isAx = useIsAx();
  const { isStacked, onWrap, onTextLayout } = useStacked([title, rise], isAx);
  const titleRef = useRef<Text>(null);
  const valueRef = useRef<Text>(null);

  // Beside the title, a taller value has wrapped: ask for the stacked layout before the paint.
  useLayoutEffect(() => {
    if (!isStacked && valueRef.current && titleRef.current) {
      if (valueRef.current.offsetHeight > titleRef.current.offsetHeight) {
        onWrap();
      }
    }
  });

  return isStacked ? (
    <View>
      <Text onLayout={onTextLayout}>{title}</Text>
      <Text>{rise}</Text>
    </View>
  ) : (
    <View className="flex-row justify-between">
      <Text ref={titleRef} onLayout={onTextLayout}>
        {title}
      </Text>
      <Text ref={valueRef}>{rise}</Text>
    </View>
  );
}
```

- The hook tries the tight layout first for each new set of values and each new text height, so a
  group that stacked at one size or one language goes back to one line where it fits again.
- `onWrap` records that the values it was last given did not fit. Call it from a layout effect, as
  above, so the stacked layout lands before the paint.
- Pass `onTextLayout` as the `onLayout` of a text whose height follows the text size and not the
  group's layout. It tells the hook that the native layout has a new size, which `fontScale`
  reports sooner than the layout does.

<!-- /README.md#dynamic-type -->

<!-- README.md#springs -->

## Springs

`springConfig`, `springStep` and `isAtRest` for motion that follows a gesture. A spring is
`{ response, damping }` as Board `id/Motion` names it: `response` is the period of its undamped swing
in seconds, and `damping` its damping ratio, `1` for no bounce. Each field defaults, to the 0.4 s
spring that ends a gesture: `{}` settles with no bounce, and `{ damping: 0.8 }` bounces slightly, as
after a flick with momentum.

| call                                              | returns                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `springConfig(spring?)`                           | `{ mass, stiffness, damping }`, a unit mass, for Reanimated's `withSpring`    |
| `springStep(state, { target, seconds, spring? })` | the `{ position, velocity }` a spring reaches `seconds` later                 |
| `isAtRest(state, target, { distance, speed })`    | whether the position is within `distance` of `target` and slower than `speed` |

```tsx
import { springConfig } from "@byarcadia-app/ui";
import { withSpring } from "react-native-reanimated";

offset.set(withSpring(0, { ...springConfig({ damping: 0.8 }), velocity }));
```

`springStep` integrates in steps of 1/240 s or shorter, so a long `seconds` stays stable. A fling
that a hook moves frame by frame, outside Reanimated's own animation, calls it with the frame's
duration until `isAtRest` is `true`. All three are worklets: call them from the UI thread as well as
from React.

<!-- /README.md#springs -->
