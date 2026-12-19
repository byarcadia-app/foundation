# Importing data

Part of the `byarcadia-app-data-export` skill. Read it to let a person import a file back.

## importDataFile

`importDataFile()` opens the system picker for a JSON file and resolves one of:

| result                       | when                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `{ kind: "canceled" }`       | the person backed out of the picker                                                 |
| `{ kind: "readable", data }` | the file's `version` is the current one and `schema` parses its payload             |
| `{ kind: "older", data }`    | any other file that `older` parses whole                                            |
| `{ kind: "newer" }`          | the file's `version` is a whole number greater than the current one                 |
| `{ kind: "unreadable" }`     | the text is not JSON, or the schema refuses the file, or there is no `older` for it |

- A file of a later version reads as `newer` before any schema sees it, so an app that has not
  updated says "update", never "damaged".
- `data` of `readable` is the output of `schema`, so a `transform` or a default applies. `data` of
  `older` is the output of `older` for the whole file; its `version` need not be a number, as a
  first shape's `"1.0"` was. Turning it into the current shape stays the app's.
- A file parses whole or not at all: a partly damaged backup is suspect, and no part of it is
  returned.
- `exportedAt` is not in the result.
