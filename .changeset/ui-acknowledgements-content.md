---
"@byarcadia-app/ui": minor
---

`AcknowledgementsContent`, `FeaturedAcknowledgementsContent` and `LicenceContent` are the
Acknowledgements screens without the sheet, for a frame of the app's own, such as a tab's push under
the native header. Each scrolls itself and takes the scroll view's `onScroll`, `scrollEventThrottle`,
`contentInsetAdjustmentBehavior`, `contentContainerClassName`, `contentContainerStyle`,
`showsVerticalScrollIndicator` and `testID`. The app's title goes in the lists' `header`, and in
`LicenceContent`'s `renderHeader(name)`. The screens draw as before.
