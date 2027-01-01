# Screen States

Part of the `byarcadia-app-ui` skill. Read it to draw what a screen, or a part of one, shows in
place of its content: [`ScreenState`](#screenstate) is the look, and
[`QueryScreenState`](#queryscreenstate) picks the state of a screen that reads data.

## Contents

- [ScreenState](#screenstate)
  - [A whole screen](#a-whole-screen)
  - [A part of a screen](#a-part-of-a-screen)
  - [Large text](#large-text)
- [QueryScreenState](#queryscreenstate)
  - [The state it shows](#the-state-it-shows)
  - [A list that fills the screen](#a-list-that-fills-the-screen)
  - [Several reads as one](#several-reads-as-one)

## ScreenState

A Screen State is one of: loading, empty, no results, failed, offline, no permission, working or
locked. `ScreenState` is its look, composed from parts as a HeroUI Native component is, so the states
of one app share a layout. The drawing, the words and the actions are the app's: the Package holds
none of them.

```tsx
// src/modules/remarks/no-remarks.tsx
import { Button, ScreenState } from "@byarcadia-app/ui";

export function NoRemarks({ onAdd }: { onAdd: () => void }) {
  const { t } = useTranslation();

  return (
    <ScreenState>
      <ScreenState.Drawing>
        <RemarksDrawing />
      </ScreenState.Drawing>
      <ScreenState.Title>{t("remarks.empty.title")}</ScreenState.Title>
      <ScreenState.Description>{t("remarks.empty.description")}</ScreenState.Description>
      <ScreenState.Actions>
        <Button onPress={onAdd}>
          <Button.Label>{t("remarks.empty.add")}</Button.Label>
        </Button>
      </ScreenState.Actions>
    </ScreenState>
  );
}
```

Each part is optional and takes the app's `className`, merged over ui's own as
[`classNames`](settings.md#classnames) are.

| part                      | what it is                                            | ui's own                                        |
| ------------------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `ScreenState`             | the scroll view that holds the parts and centres them | takes the props of React Native's `ScrollView`  |
| `ScreenState.Drawing`     | a view for the app's drawing, which VoiceOver skips   | centred                                         |
| `ScreenState.Title`       | a `Text` VoiceOver reads as a heading                 | 24 pt semibold, centred, in `foreground`        |
| `ScreenState.Description` | a `Text` under the title                              | 17 pt, centred, at most 320 pt wide, in `muted` |
| `ScreenState.Actions`     | a view for the app's buttons, one under the other     | centred, each button as wide as its words       |

- On `ScreenState`, `className` paints the scroll view and `contentContainerClassName` lays the
  parts out, such as `justify-start` for a state at the top of its room.
- Buttons as wide as the state: `className="self-stretch items-stretch"` on `ScreenState.Actions`.
- VoiceOver skips the drawing and everything in it, so what a drawing says goes into the title or
  the description too.
- It paints no background, so the screen's or the sheet's colour shows through.
- While a toast is up, its button stays clear of it
  ([A ScreenState under a toast](providers.md#a-screenstate-under-a-toast)).
- It needs no provider.

### A whole screen

Put it in the screen's `ScreenLayout`, which takes the safe-area insets; `ScreenState` takes no side
inset of its own.

```tsx
<ScreenLayout padding="standalone" scrolls={false}>
  <NoRemarks onAdd={add} />
</ScreenLayout>
```

With `scrolls={false}` the screen stands still and the state fills it, centred. The state is its own
scroll view, so large text still scrolls. Under a native header this holds for an opaque bar only,
which on iOS 26 takes `headerTransparent: false`
([Native headers](screen-layout.md#native-headers)). Under a large title or a transparent bar, leave
`scrolls` at its default: the state stands at the top of the content, at its own height.

### A part of a screen

In a list, it is the `ListEmptyComponent`. It takes the height of its content, so give the list's
content `grow` to centre the state in the whole list.

```tsx
<FlatList
  data={remarks}
  renderItem={renderRemark}
  contentContainerClassName="grow"
  keyboardShouldPersistTaps="handled"
  ListEmptyComponent={<NoRemarks onAdd={add} />}
/>
```

Under a large title or a transparent bar, the whole list runs under the bar: a state centred by
`grow` sits low, and the list scrolls by about the bar's height. Without `grow` the state stands at
the top of the content.

The list scrolls a tall state clear of a toast once it has room under its content: from
`useScreenScroll()` in a `scrolls="child"` layout, or as any scroll view of the app's own, from
[`useToastRoom()`](providers.md#room-under-a-toast).

A list under a search field needs `keyboardShouldPersistTaps="handled"`: with React Native's default,
the list takes the first tap to hide the keyboard, before the state's action sees it.

### Large text

The state is a scroll view: where its room is less than its content, as at the accessibility text
sizes, the person scrolls to the actions. The texts grow with Dynamic Type, with no cap.

- The title grows as an iOS `title2` does, more slowly than the body, so at the accessibility sizes
  iOS breaks fewer long words in two. `dynamicTypeRamp` on `ScreenState.Title` picks another text
  style.
- The actions take the Package's [`Button`](buttons-and-icons.md#button), which grows with a label
  that wraps. A button of a fixed height cuts its label off.

## QueryScreenState

A screen that reads data hands its query result to `QueryScreenState` and draws none of the choice
itself. It does not compile without its `loading`, `empty` and `failed` forms.

```tsx
// src/modules/remarks/remarks-list.tsx
import { Button, QueryScreenState, ScreenState } from "@byarcadia-app/ui";
import { Skeleton } from "heroui-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useRemarks } from "@/db";
import { useReportedError } from "@/infra/error-reporting";

import { NoMatches } from "./no-matches";
import { NoRemarks } from "./no-remarks";
import { Remarks } from "./remarks";

function RemarksFailed({ retry }: { retry: () => void }) {
  const { t } = useTranslation();

  return (
    <ScreenState>
      <ScreenState.Title>{t("remarks.failed.title")}</ScreenState.Title>
      <ScreenState.Actions>
        <Button onPress={retry}>
          <Button.Label>{t("common.tryAgain")}</Button.Label>
        </Button>
      </ScreenState.Actions>
    </ScreenState>
  );
}

// At module scope: lint refuses a prop that draws elements inside the component.
const remarksFailed = (retry: () => void) => <RemarksFailed retry={retry} />;

export function RemarksList({ search }: { search: string }) {
  const { t } = useTranslation();
  const remarks = useRemarks(search);
  useReportedError(remarks.error, "remarks.read");

  return (
    <QueryScreenState
      query={remarks}
      isEmpty={(rows) => rows.length === 0}
      loading={
        <View className="gap-3">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </View>
      }
      empty={search === "" ? <NoRemarks /> : <NoMatches />}
      failed={remarksFailed}
      refreshFailedNotice={t("common.refreshFailed")}>
      {(rows) => <Remarks rows={rows} />}
    </QueryScreenState>
  );
}
```

`src/db/index.ts` exports `useRemarks`: a Module enters the database through its index.
`useReportedError` reports the failed read once, under an operation the app's `Operation` union lists first, such as `"remarks.read"`; the Starter holds it, and
`references/reporting.md` of the `byarcadia-app-error-reporting` skill says how an app without it
writes its own. `QueryScreenState` reports nothing.

| prop                  | what it is                                                      |
| --------------------- | --------------------------------------------------------------- |
| `query`               | `data`, `isError` and `refetch`, as TanStack Query returns      |
| `isEmpty`             | whether the data there is counts as empty                       |
| `loading`             | the form of a first read that takes long                        |
| `empty`               | the form of empty data, such as empty or no results             |
| `failed`              | the form of a failed first read; `retry` reads again            |
| `refreshFailedNotice` | the words of the notice when a refresh fails                    |
| `noticeClassName`     | the notice's classes, such as `mx-4`; it has no margin          |
| `noticePlacement`     | `ahead` of the content, the default, or placed by the `content` |
| `children`            | the content, from the data and the notice it places             |

### The state it shows

| the query has     | it shows                                                               |
| ----------------- | ---------------------------------------------------------------------- |
| data              | `empty` when `isEmpty` says so, the content otherwise                  |
| data and an error | the same, with the notice: a failed refresh never takes the data away  |
| an error, no data | `failed`                                                               |
| neither           | nothing for 300 ms, so a quick read shows no flash, and then `loading` |

- `data` is missing only when it is `undefined`: a read that answers `null` has data, and `isEmpty`
  decides about it.
- **No results** is the app's `empty`, picked by what the app searches or filters by, as above. An
  app that filters rows it already has counts them in `isEmpty`: `!rows.some(matches)`.
- `retry` calls `refetch` with no argument, so it goes straight into `onPress`. With no data,
  TanStack Query drops the error as it reads again: the screen is blank for 300 ms, then loads.
- Loading is HeroUI Native's [`Skeleton`](https://heroui.com/docs/native/components/skeleton), shaped
  like the content, or its [`Spinner`](https://heroui.com/docs/native/components/spinner), as
  `<ScreenState><Spinner /></ScreenState>`.
- The notice is HeroUI's `Alert`, gone once a read succeeds.
- A query that is disabled, or pauses without a network, has no data and no error, so it keeps
  loading: draw the offline state, or what waits for the query to be enabled, in its place.
- It reads no provider of `ui`; `Alert` needs HeroUI's, which `UiProviders` renders.

### A list that fills the screen

In [`scrolls="child"`](screen-layout.md#scrolling), the list is the screen's scroll view. A notice
ahead of it would lie under a large title or a transparent bar, so the list places it.

The list draws the empty state too, as its `ListEmptyComponent`, so the notice stays with it:
`isEmpty` answers `false`. The `empty` prop would put the notice ahead of its form.

The other forms stand outside the list, so what needs the screen's insets takes them from a scroll
view of its own:

- A `loading` form of plain views gets no inset and no gutter from the screen, so it always does.
- A `ScreenState` form does under a large title or a transparent bar, where one that fills the screen
  rests centred on one visit and about the bar's height lower on another. Elsewhere it stays
  unwrapped, and centred.

```tsx
// src/modules/remarks/all-remarks.tsx
import { QueryScreenState, useScreenScroll } from "@byarcadia-app/ui";
import type { ReactNode } from "react";
import Animated from "react-native-reanimated";

import { useRemarks } from "@/db";
import { useReportedError } from "@/infra/error-reporting";

import { remarksForms } from "./remarks-forms";
import { renderRemark } from "./render-remark";

// This screen is under a large title.
function UnderTheBar({ children }: { children: ReactNode }) {
  const scroll = useScreenScroll();

  return <Animated.ScrollView {...scroll}>{children}</Animated.ScrollView>;
}

const failedUnderTheBar = (retry: () => void) => (
  <UnderTheBar>{remarksForms.failed(retry)}</UnderTheBar>
);

export function AllRemarks() {
  const scroll = useScreenScroll();
  const remarks = useRemarks("");
  useReportedError(remarks.error, "remarks.read");

  return (
    <QueryScreenState
      {...remarksForms}
      isEmpty={() => false}
      loading={<UnderTheBar>{remarksForms.loading}</UnderTheBar>}
      failed={failedUnderTheBar}
      query={remarks}
      noticePlacement="content">
      {(rows, notice) => (
        <Animated.FlatList
          data={rows}
          renderItem={renderRemark}
          ListHeaderComponent={notice ?? undefined}
          ListEmptyComponent={remarksForms.empty}
          {...scroll}
        />
      )}
    </QueryScreenState>
  );
}
```

`remarksForms` holds the other props of the example above, its `empty` a `ScreenState` element.

### Several reads as one

A screen that needs two reads hands `QueryScreenState` one query: it has failed once either of them
has, and "Try Again" reads only the failed ones again. The Starter holds `readsAsOne` in
`src/infra/query-client/`; the Package has none.

```tsx
// src/modules/remarks/remarks-with-authors.tsx
import { QueryScreenState } from "@byarcadia-app/ui";

import { useAuthors, useRemarks } from "@/db";
import { useReportedError } from "@/infra/error-reporting";
import { readsAsOne } from "@/infra/query-client";

export function RemarksWithAuthors() {
  const remarks = useRemarks("");
  const authors = useAuthors();
  useReportedError(remarks.error, "remarks.read");
  useReportedError(authors.error, "authors.read");

  const data =
    remarks.data !== undefined && authors.data !== undefined
      ? { remarks: remarks.data, authors: authors.data }
      : undefined;

  return (
    <QueryScreenState
      {...remarksForms}
      query={{ data, ...readsAsOne([remarks, authors]) }}
      isEmpty={({ remarks }) => remarks.length === 0}>
      {({ remarks, authors }) => <Remarks remarks={remarks} authors={authors} />}
    </QueryScreenState>
  );
}
```

- `data` is there once every read has landed, and `isError` is true once one has failed: the
  screen keeps its data through a failed refresh, as with one read.
- `refetch` reads the failed reads only. A read that holds is not read again.
- An app without `readsAsOne` filters the reads that `isError` names and calls `refetch` on each of
  them.
