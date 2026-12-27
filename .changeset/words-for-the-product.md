---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-copy` settles an app's message and voice, writes its words and reviews them for the product, beside the language checks.

- **The message.** An app keeps what it says about itself and its own voice in `docs/product/message.md`. The skill fills it from the brief and the spec, leaves what nobody answered open, and writes four texts in two or three voices for the dev to choose from.
- **Writing.** It writes the words of a screen, a paywall, a listing or the headlines of store images by the same rules.
- **The product review.** One reader of the source language asks whether the words do their job for the product, before the languages are read: at most fifteen rows, numbered `p-1` onwards. Asked for by the dev, the review stops after that table and goes on to the languages once they have decided.
- `byarcadia-app-app-setup` has the message settled before the first screen, and `byarcadia-app-design`, `byarcadia-app-release` and `byarcadia-app-store-shots` have their words written there.

Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app made before this release has no message yet: ask for it with `byarcadia-app-copy`.
