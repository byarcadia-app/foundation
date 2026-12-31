---
"@byarcadia-app/ui": patch
---

`createRedirectSystemPath` stops a link the router cannot read, such as
`myapp://expo-development-client/?url=http%3A%2F%2F%5B`, which ended a Release app at launch. A cold
one opens `gateHref`, and one that reaches the open app is dropped; every other link passes as
before. An app that checks the address itself after the gate can delete that check. Nothing breaks.
