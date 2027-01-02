---
"@byarcadia-app/scripts": minor
---

**Breaking:** `bascripts privacy-promises` fails on a text in a language with no phrases, and reports
it as `UNCHECKED`, where it passed with a note. Have a person read those texts, then name the
language in `.ai/privacy-promises.json`. For an app with Italian texts:

```diff
- privacy-promises: no phrases for it: review those texts by hand    (exit 0)
+ UNCHECKED it: no phrases for this language, so this is not a pass  (exit 1)
```

The entry that lets it pass once they are read:

```json
{
  "unchecked": [{ "language": "it", "reason": "a native speaker reads each release" }]
}
```

The command finds privacy promises in French, Spanish and Dutch too, beside English, German and
Polish. `Language` and `LANGUAGES` of `@byarcadia-app/scripts/privacy-promises` hold `fr`, `es` and
`nl`.
