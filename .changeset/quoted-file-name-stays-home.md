---
"@byarcadia-app/error-reporting": patch
---

`createSentryOptions` replaces a name that a message quotes with no path by `<file>`, as in Cocoa's
`You don’t have permission to save the file “<file>” in the folder “<file>”.` It goes by curly and angled quote marks, so
any other text in them becomes `<file>` too. A file name in a path is taken whole when it holds an apostrophe inside a
word. Some languages, such as Dutch and Arabic, write a name in straight quotes or in none, and it still reaches
Sentry: the Topic file `references/sentry-options.md` lists each case. Nothing breaks: no export changes.
