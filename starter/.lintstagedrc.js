// What the pre-commit hook runs on the staged files. Each tool leaves out what its own config
// ignores, and `--no-error-on-unmatched-pattern` passes a commit where that is every file.
// `--disable-nested-config`: a clone under references/ carries its own lint and format config.
const format = "pnpm exec oxfmt --disable-nested-config --no-error-on-unmatched-pattern";
const lint =
  "pnpm exec oxlint --type-aware --disable-nested-config --fix --no-error-on-unmatched-pattern";

module.exports = {
  "*.{js,jsx,ts,tsx,mjs,mts,cjs}": [lint, format],
  "*.{json,md,css,yaml,yml}": format,
};
