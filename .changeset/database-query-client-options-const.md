---
"@byarcadia-app/database": minor
---

**Breaking:** `createQueryClientOptions()` took no argument and returned a literal, so it is now the
constant `queryClientOptions`.

```diff
- import { createQueryClientOptions } from "@byarcadia-app/database";
- const queryClient = new QueryClient(createQueryClientOptions());
+ import { queryClientOptions } from "@byarcadia-app/database";
+ const queryClient = new QueryClient(queryClientOptions);
```
