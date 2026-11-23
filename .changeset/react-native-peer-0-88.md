---
"@byarcadia-app/biometrics": minor
"@byarcadia-app/data-export": minor
"@byarcadia-app/database": minor
"@byarcadia-app/payments": minor
"@byarcadia-app/reminders": minor
"@byarcadia-app/store-review": minor
"@byarcadia-app/ui": minor
---

**Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

```diff
- "expo": "~57.0.24",
- "react-native": "0.86.3",
+ "expo": "~58.0.25",
+ "react-native": "0.88.1",
```
