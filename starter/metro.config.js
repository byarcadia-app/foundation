const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { withUniwindConfig } = require("uniwind/metro");

// Expo's config plus the Debug IDs that match source maps in Sentry.
const config = getSentryExpoConfig(__dirname);

// Uniwind stays the outermost wrapper; `withMigrations` goes inside it with the first table.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./src/uniwind-types.d.ts",
});
