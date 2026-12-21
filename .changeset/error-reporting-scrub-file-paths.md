---
"@byarcadia-app/error-reporting": patch
---

`createSentryOptions` keeps the last segment of a file path out of every exception value and the event
message it sends, the linked causes included. A native file error quotes the path, and an app's file name can carry
what a person wrote; the directories stay and the file name becomes `<file>`.
