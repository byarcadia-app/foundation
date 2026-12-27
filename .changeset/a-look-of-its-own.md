---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-design` leads the dev to a look of the app's own, and says what is fixed in every app and what is not.

- **The direction.** For a new app, or a change of the whole look, the skill draws three directions that differ in layout on the main screen, the most ordinary list and the first page of the introduction, in light and in dark. A fresh agent compares them, with the dev's other apps when the dev has an overview. The dev picks by looking, and `docs/design/direction.md` keeps the choice, with each rejected one and its reason.
- **What is fixed.** One table separates what is the same in every app from what the app decides: its ground, type, accent, layouts, paywall scene and store images.
- **The paywall** keeps one button, one price and one scene. How it shows the benefits is the app's own.
- **A work screen** still carries no drawing, and shows the idea of the app in how it presents its data. On a scale or a bar, colour marks only what was measured.
- `byarcadia-app-store-shots` no longer fixes the composition of a frame or of the last frame, and `byarcadia-app-app-setup` has the direction chosen after the message and before the first Board.

Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app that has its look keeps it: ask `byarcadia-app-design` to fill `docs/design/direction.md` from its Boards.
