// `inline-import` turns each `.sql` import of the drizzle migrations into the file's text.
// Metro runs this file in Node, and `api` has no type here.
/* oxlint-disable typescript/no-unsafe-call, typescript/no-unsafe-member-access */
module.exports = function babelConfig(api) {
  api.cache(true);

  return {
    presets: ["babel-preset-expo"],
    plugins: [["inline-import", { extensions: [".sql"] }]],
  };
};
