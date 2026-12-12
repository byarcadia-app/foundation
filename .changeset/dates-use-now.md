---
"@byarcadia-app/dates": minor
---

Adds `useNow(): Date`, the present renewed at the turn of each minute and at every return to the foreground, with its one timer and its one `AppState` listener removed on unmount. The Package gains two peers for it, `react` (^19) and `react-native` (>=0.88), which an Expo app already has, so no app changes to take it.
