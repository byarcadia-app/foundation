---
"@byarcadia-app/ui": patch
---

A bottom toast covers no centred button of a `ScreenLayout`. Content that ends under a toast rises
until it ends clear of it, with `scrolls={false}` or in a screen that scrolls and has nothing to
scroll, and goes back as the toast leaves. Content that fills the screen stays. Under Reduce Motion
nothing animates.

In a `ScreenLayout` sheet that iOS fits to its content, a toast stands 6 pt over a button pinned with
`useToastAnchor`, and over the footer: it stood lower by the home indicator's inset and hid the label.
In every sheet the button is measured again as iOS resizes the sheet, so a toast no longer stands at
the height the sheet had before.

Nothing breaks, and an app that passes `focus` changes nothing. A hand-written test stand-in of
`KeyboardAwareScrollView` hands `innerViewRef` the view that holds its content, or a test sees no
content rise.
