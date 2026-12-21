# Swipe pager

Part of the `byarcadia-app-ui` skill. Read it to add pages a person swipes through, such as onboarding, or to keep a touch on a page from turning it.

## SwipePager

Pages side by side, for an onboarding or any flow a person swipes through. The pages follow the
finger, a third of the way past the first and the last, and settle with the 0.4 s spring that does
not bounce. A flick, 0.4 pt/ms or faster, turns one page however short
it is, and bounces slightly. A slow release lands on the nearest page.

```tsx
// src/modules/onboarding/onboarding-screen.tsx
import { SwipePager } from "@byarcadia-app/ui";
import { useAnimatedRef } from "react-native-reanimated";

const [page, setPage] = useState(0);
const sunArea = useAnimatedRef<View>();

<SwipePager
  page={page}
  onPageChange={setPage}
  claims={[{ page: 0, area: sunArea }]}
  testID="onboarding.pager">
  <ArcPage key="arc" sunArea={sunArea} />
  <BandsPage key="bands" />
  <WidgetsPage key="widgets" />
</SwipePager>;
```

- Each child is a page, as wide as the pager. VoiceOver reads the page shown alone.
- `page` is the app's: a "Continue" button sets it, and the pager settles there without calling
  `onPageChange` back. A swipe calls `onPageChange` with the page it lands on, the page it started
  from too when it lands back there. A throw from it reaches `UiProvider`'s `onError` as
  `"ui.swipePager.pageChange"`, and the pager still lands.
- A finger that moves 10 pt sideways takes the pan; one that moves 10 pt up or down first leaves it
  to a scroll view on the page.
- Under Reduce Motion the pages do not follow the finger and nothing springs: a 40 pt swipe or a
  flick turns one page, and every change of page, a swipe's or the app's, cross-fades over 200 ms.
  The fade runs with `ReduceMotion.Never`, as it is the Reduce Motion form itself.
- It renders no route and holds no words: the buttons and their labels stay in the app's screen. The
  dots are `PagerDots`.

### Claims

A view of the app's on a page, such as a slider, keeps its own touches through `claims`. Each claim
names the page the view sits on and an `AnimatedRef` set on the view. A touch that starts inside
the view's box on screen, while its page shows, never turns the page; the view's own gesture takes
it. A claim on another page, or on a view with no box on screen yet, keeps nothing.

The pager measures each claimed view as the touch begins, on the UI thread, so a view that moves,
such as one that draws in, keeps its touches wherever it stands.

## PagerDots

The dots under a `SwipePager`, one per page. Set them in the screen's footer, not in the pager.

```tsx
import { PagerDots } from "@byarcadia-app/ui";

<PagerDots
  page={page}
  total={PAGES.length}
  label={(current) => t("onboarding.page", { page: current + 1 })}
  classNames={{ activeDot: "bg-accent" }}
/>;
```

- The dots are one accessible image. `label` gives its words, `page` from 0; the Package ships no copy.
- A dot is `size-2 rounded-full`, `bg-foreground` on the shown page and `bg-foreground/25` on the
  others. `classNames.dot` reaches every dot and `classNames.activeDot` the shown one; both merge over
  those defaults.
