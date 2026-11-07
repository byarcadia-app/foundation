---
"@byarcadia-app/ui": minor
---

`Button` is HeroUI's `Button`, its props untouched, with the provider's light haptic on each press,
and `Button.Label` beside it; a disabled one plays none. `BackHeader` is the row above a standalone
screen: a plain `chevron.left` `IconButton` labelled with the provider's `labels.goBack`, and a slot
opposite it. Its press goes back when the router can and replaces to `fallbackHref`, `"/"` by
default, when a deep link opened the screen alone; `onPress` replaces both. `side="end"` puts the
button in the end corner with no slot. The agent skill carries both README sections.
