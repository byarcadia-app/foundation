---
"@byarcadia-app/scripts": minor
"@byarcadia-app/agent-skills": minor
---

`bascripts privacy-promises` fails on a text that promises what the phone or a report does with a person's data, such as "your notes stay on your iPhone" or "no report holds your notes", in English, German and Polish. It reads the translations, the permission texts, the listing and the review notes, and names the file, the key and a wording that holds. Nothing breaks: an app that already runs turns it on with one more entry in `gate.steps` of `.ai/agentic.config.json`, and a new app has it from the Starter.

```json
{ "command": "pnpm exec bascripts privacy-promises" }
```

A sentence that only says where a thing is, such as a file after a step that failed, goes into `.ai/privacy-promises.json` with its `file`, `key`, `sentence` and `reason`. `@byarcadia-app/scripts/privacy-promises` exports the same phrases as `privacyPromises(text, language)`, for the check of a site.

`byarcadia-app-copy` says what to write in place of "stays on your iPhone" and "never leaves your iPhone", and looks for a privacy promise in the permission texts and the App Review notes too. Run the skills sync after the bump.
