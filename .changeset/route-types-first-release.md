---
"@byarcadia-app/route-types": minor
---

First release. A CLI, `route-types`, that writes Expo Router's typed routes,
`.expo/types/router.d.ts`, without starting the dev server, so a fresh clone and CI type-check every
`href`. It runs the generator `expo start` runs, resolved through the app's `expo`, and reads the
routes directory and the expo-router plugin's options from the app config as `expo start` does. It
fails when `experiments.typedRoutes` is off or when the generator wrote nothing. Tested on `expo`
57.0.24 and `expo-router` 57.0.22.
