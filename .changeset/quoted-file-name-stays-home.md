---
"@byarcadia-app/error-reporting": patch
---

`createSentryOptions` replaces a name that a message quotes with no path by `<file>`, as in Cocoa's
`You don’t have permission to save the file “<file>” in the folder “<file>”.` It goes by curly and angled quote marks, so
any other text in them becomes `<file>` too, and a name in straight quotes, as Cocoa writes it in Dutch and Arabic, still
reaches Sentry.
