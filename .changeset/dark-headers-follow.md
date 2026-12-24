---
"@byarcadia-app/ui": patch
---

The `byarcadia-app-ui` skill says what an app wires for a native header and the status bar to follow light and dark: expo-router's `ThemeProvider` around the root `Stack`, and a `statusBarStyle` screen option. Without the theme a header stays light in dark mode, whatever `useBarOptions` colours. Without the option a scheme chosen in the app can leave the status bar black on a dark ground. No code changes. An app made from the Starter holds the wiring; an app that is set up already adds it as the skill shows.
