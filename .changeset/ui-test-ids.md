---
"@byarcadia-app/ui": minor
---

Every interactive component takes `testID` and forwards it to the native element an automation tool reads, the accessibility identifier on iOS. `BackHeader` takes `testID` and hands it to its `IconButton`, and `ScrollHeader` takes `titleTestID` for its title button. The README and the skill state the `<surface>.<element>` convention for the value, so a scenario selects by id, never by a translated label.
