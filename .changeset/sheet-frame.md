---
"@byarcadia-app/ui": minor
"@byarcadia-app/agent-skills": patch
---

`SheetFrame` frames a native sheet, so an app writes no side inset, height cap or sheet footer of its
own. With `fits="content"` a form sheet is as tall as its content, scrolls past the tallest sheet and
ends above the keyboard, with its `footer` always in view. By default the frame fills the sheet and
the app's own scroll view stands clear of the side insets.

```tsx
<SheetFrame fits="content" barHeight={useHeaderHeight()} footer={<SaveButton />}>
  <NameField />
</SheetFrame>
```

Nothing breaks. `byarcadia-app-stack-rules` names `SheetFrame` among the frames of a sheet.
