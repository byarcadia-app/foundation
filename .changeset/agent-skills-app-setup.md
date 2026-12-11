---
"@byarcadia-app/agent-skills": minor
---

The Package ships `byarcadia-app-app-setup`, a skill that sets up a new Consumer App on the stack in order: `create-expo-app` on SDK 58 and `package.json`, the config files the app keeps, the Packages and Tools pinned exactly, `oxlint.config.mts` with the Layers, `app.config.ts` and `eas.json`, the env parse in `src/config/`, the Layers of `src/`, the root layout, the `store/` data, and `pnpm mcp:setup` and `pnpm skills:sync`. It points at `dw-sdlc` for the agent side and at the `writing-for-agents` and `domain-modeling` skills for the docs skeleton.
