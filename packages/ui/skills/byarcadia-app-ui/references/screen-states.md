# Screen States

Part of the `byarcadia-app-ui` skill. Read it to draw what a screen, or a part of one, shows in
place of its content.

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
- It reads no provider.

### A whole screen

Put it in the screen's `ScreenLayout`, which takes the safe-area insets; `ScreenState` takes no side
inset of its own.

```tsx
<ScreenLayout padding="standalone" scrolls={false}>
  <NoRemarks onAdd={add} />
</ScreenLayout>
```

With `scrolls={false}` the screen stands still and the state fills it, centred. The state is its own
scroll view, so large text still scrolls. Under a native header this holds for an opaque bar only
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

A list under a search field needs `keyboardShouldPersistTaps="handled"`: with React Native's default,
the list takes the first tap to hide the keyboard, before the state's action sees it.

### Large text

The state is a scroll view: where its room is less than its content, as at the accessibility text
sizes, the person scrolls to the actions. The texts grow with Dynamic Type, with no cap.
