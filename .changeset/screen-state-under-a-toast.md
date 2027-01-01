---
"@byarcadia-app/ui": patch
---

A bottom toast covers no button of a `ScreenState`. The parts of the state rise until they end clear of the toast and go back as it leaves, with any `scrolls` of the `ScreenLayout`, as a list's `ListEmptyComponent`, in a sheet and on a page of a `SwipePager`. Where the state has too little height, as at large text, the parts scroll clear. Under Reduce Motion nothing animates.

Nothing breaks, and an app that passes `focus` to `UiProviders` changes nothing. An app that moved a `ScreenState` off a toast itself can drop that code. A test that reads the classes of the content finds `contentContainerClassName` and `contentContainerStyle` on the view inside the scroll view's content container.
