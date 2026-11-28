---
"@byarcadia-app/ui": minor
"@byarcadia-app/anti-slop": patch
---

`CapsuleButton` is a text button in a 36 pt capsule on iOS 26 Liquid Glass, for chrome that carries
a word, such as a "Now" that brings a view back to the present. It takes the gates `IconButton`
takes, both of expo-glass-effect's and Reduce Transparency, and is HeroUI's `Button` where glass
cannot render. `default` is untinted glass behind a hairline with the label in the accent colour;
`accent` tints the glass. A 4 pt `hitSlop` takes the tap target to 44 pt where the parent leaves
room for it. anti-slop's `no-glass-view-outside-icon-button` names `CapsuleButton` in its message.
Nothing breaks.
