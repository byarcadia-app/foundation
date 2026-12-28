---
"@byarcadia-app/scripts": patch
---

`store shots-export` takes a runtime cache filled from today's `list_files` reply, which names
`artifact-type/dc-runtime.js` in `of_type_paths_and_bytes` with its byte count and no `sha256`. It
refused every such cache. A runtime of another size is still refused, and a reply that does not name
it says so. Nothing breaks: a saved reply that gives the runtime's `sha256` works as before.
