---
"@byarcadia-app/analytics": patch
---

The README and the agent skill say why the app mounts no `PostHogProvider`: the client captures the lifecycle itself, `useScreenTracking` sends the screens, `track` works outside React, the provider's touch autocapture can read text, and with the switch off no client exists to provide. The skill names a provider the app already has to the owner and never removes it unasked. No API changes.
