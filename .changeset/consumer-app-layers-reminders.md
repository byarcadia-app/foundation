---
"@byarcadia-app/reminders": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the reminders, the golden hour window and the notification tap live in the reminders module, `src/modules/reminders/`. The skill keeps the layout an app already has and never moves its files. No API changes.
