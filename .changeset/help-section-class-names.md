---
"@byarcadia-app/ui": minor
---

`HelpSection` takes `classNames`, so an app sizes it like its other settings rows: `row` and `title` for its three rows, `card` and `separator` for its card, each merged over ui's own. The entry exports their type, `HelpSectionClassNames`. Nothing breaks: a card without them draws as before.
