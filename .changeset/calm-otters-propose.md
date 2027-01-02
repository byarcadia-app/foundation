---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-keywords` answers three requests: research an idea or a niche with its competitors, propose a new app's listing with three simulated variants, and look at a released app. `byarcadia-app-release` does the research and the proposal before the App Store Connect record, takes the picked name into it, checks the listing on request before submission, and tracks the keywords and competitors after the release. Research goes to `store/research/<date>-applyra.md`.

Run the skills sync after the bump. Nothing breaks: an app already in the App Store keeps its listing.
