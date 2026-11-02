import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// The policy is YAML, so there is nothing to pack: this holds the test project alone.
const config: UserWorkspaceConfig = defineProject({});

export default config;
