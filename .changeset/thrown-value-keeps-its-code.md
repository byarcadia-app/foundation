---
"@byarcadia-app/error-reporting": patch
---

`captureException` and `reportRejection` keep the `code` of a thrown value that is no `Error` when it is a fixed word or a
whole number, so the report says `A thrown non-Error value: ERR_NO_FILE`. The rest of the value stays on the device.
Nothing breaks: a value with no such code is reported as `A thrown non-Error value`.
