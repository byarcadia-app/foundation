---
"@byarcadia-app/oxlint-config": minor
---

`folderProblems` of `./testing` takes `src/shared/` in `crowded`, with the number of its files outside a topic folder, so an app whose `shared/` is still flat can adopt the test and move them later. One file more fails, and so does a number that is too high. Nothing breaks: an app that does not list `src/shared/` gets a line for each such file.
