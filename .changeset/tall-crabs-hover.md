---
"@byarcadia-app/ui": minor
---

`UiProviders` takes `toastInsets`, HeroUI's toast insets, so a bottom toast can stand above a native
tab bar: `toastPlacement="bottom"` with `toastInsets={{ bottom: 90 }}`. An edge it names replaces
HeroUI's distance from that edge of the screen, the safe area inset included. Nothing breaks: without
the prop every toast sits where it did.
