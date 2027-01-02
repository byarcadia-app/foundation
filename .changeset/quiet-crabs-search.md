---
"@byarcadia-app/scripts": minor
---

`bascripts mcp setup` registers `expo` only: Applyra takes the place of Astro, and an app declares its MCP server in a `.mcp.json` of its own, as the Starter's does. `store listing --check` words its refusal of a store code for no one tool, and accepts the same files.

Nothing breaks: the command removes nothing already registered. Remove Astro by hand:

```sh
claude mcp remove astro --scope user    # the account's registration
claude mcp remove astro --scope local   # in a project that registered its own
```
