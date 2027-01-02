---
"@byarcadia-app/agent-skills": patch
"@byarcadia-app/ui": patch
---

An unknown link no longer closes an unread onboarding in an app that follows the skills.
`byarcadia-app-stack-rules` and `byarcadia-app-ui` say that an onboarding opened as a modal over the
first screen needs `createRedirectSystemPath` in `+native-intent.tsx`, with no `FirstRunGate`.

An app with such an onboarding and no guard adds it, with its own flag:

```ts
// src/app/+native-intent.tsx
import { createRedirectSystemPath } from "@byarcadia-app/ui";

import { getStored } from "@/infra/storage";

export const redirectSystemPath = createRedirectSystemPath({
  isComplete: () => getStored("onboardingComplete"),
});
```

Until the flag is true the guard stops every link, one to a real screen too: it drops a link to the
open app, and a link that opens the closed app goes to the first screen.
