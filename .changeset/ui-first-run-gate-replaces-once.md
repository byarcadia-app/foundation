---
"@byarcadia-app/ui": patch
---

`FirstRunGate` replaces once under StrictMode, and its docs state when the replace lands: with expo-router's effect-run queue, after the first commit. A `keyboardBlock` no longer squeezes its field when the keyboard falls before the block's `measureInWindow` answers.
