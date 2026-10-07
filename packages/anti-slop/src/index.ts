import { definePlugin } from "@oxlint/plugins";
import type { Plugin } from "@oxlint/plugins";

// Register each rule here by its kebab-case name; its file and test sit in `rules/`.
const plugin: Plugin = definePlugin({
  meta: { name: "anti-slop" },
  rules: {},
});

export default plugin;
