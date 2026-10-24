import type { UserConfig } from "vite-plus/pack";

import { base } from "../../tsdown.base.ts";

const config: UserConfig = { ...base, entry: "src/index.ts" };

export default config;
