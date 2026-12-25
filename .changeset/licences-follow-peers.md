---
"@byarcadia-app/scripts": patch
---

`bascripts licences` lists a package that ships and that only a peer dependency installs, an optional
one included. `expo-router` 58.0.35 takes `@react-native-masked-view/masked-view` that way, and the
command stopped there with `ships, but no production dependency installs it`. Nothing breaks: a list
that is up to date stays the same.
