---
"@byarcadia-app/scripts": patch
"@byarcadia-app/agent-skills": patch
---

The plan of `bascripts store shots` checks an iPhone Duo set against App Store Connect at the size its files have, so a landscape set is checked at 2853 × 2007 and no longer at the portrait size. The `byarcadia-app-store-shots` skill has no look-up by hand for a landscape set.
