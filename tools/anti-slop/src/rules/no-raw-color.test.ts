// oxlint-disable anti-slop/no-raw-color -- each case writes a raw colour as the code under test.
import { RuleTester } from "oxlint/plugins-dev";

import { noRawColorRule } from "./no-raw-color.ts";

// A relative `filename` sits under the tester's `cwd`, which stands for the app's root.
const palette = "src/theme/palette.ts";
const otherFile = "src/modules/today/arc.tsx";
const options = [{ palette }];

function errors(color: string) {
  return [{ messageId: "rawColorOutsidePalette", data: { color, palette } }];
}

function errorsWithoutPalette(color: string) {
  return [{ messageId: "rawColor", data: { color } }];
}

new RuleTester().run("no-raw-color", noRawColorRule, {
  valid: [
    {
      name: "a hex in the palette file",
      code: 'export const accent = "#3c4f76";',
      filename: palette,
      options,
    },
    {
      name: "an rgb() in the palette file",
      code: 'export const scrim = "rgb(0, 0, 0)";',
      filename: palette,
      options,
    },
    {
      name: "an rgba() template in the palette file",
      code: "export const wash = (alpha: number) => `rgba(60, 79, 118, ${alpha})`;",
      filename: palette,
      options,
    },
    {
      name: "a palette option written with a leading `./`",
      code: 'export const accent = "#3c4f76";',
      filename: palette,
      options: [{ palette: `./${palette}` }],
    },
    {
      name: "a theme token",
      code: 'const style = { color: "var(--color-accent)" };',
      filename: otherFile,
      options,
    },
    {
      name: "a theme class",
      code: '<View className="bg-surface text-foreground" />;',
      filename: otherFile,
      options,
    },
    {
      name: "a colour read from the palette",
      code: 'import { accent } from "@/theme/palette"; const style = { color: accent };',
      filename: otherFile,
      options,
    },
    {
      name: "a named colour",
      code: 'const style = { backgroundColor: "transparent", color: "white" };',
      filename: otherFile,
      options,
    },
    {
      name: "a link fragment",
      code: 'const href = "/settings#add";',
      filename: otherFile,
      options,
    },
    {
      name: "an HTML entity",
      code: 'const html = "&#123;";',
      filename: otherFile,
      options,
    },
    {
      name: "a hash of five hex digits",
      code: 'const issue = "#40911";',
      filename: otherFile,
      options,
    },
    {
      name: "a hash followed by a word",
      code: 'const tag = "#facebook";',
      filename: otherFile,
      options,
    },
    {
      name: "an identifier ending in rgb",
      code: 'const call = "toRgb(value)";',
      filename: otherFile,
      options,
    },
    {
      name: "a word before a bracket",
      code: 'const label = "Lab (beta)";',
      filename: otherFile,
      options,
    },
    {
      name: "a colour function over a theme token",
      code: 'const style = { color: "rgb(var(--color-accent))" };',
      filename: otherFile,
      options,
    },
    {
      name: "a token with alpha in an arbitrary class value",
      code: '<View className="bg-[rgba(var(--color-accent),0.5)]" />;',
      filename: otherFile,
      options,
    },
    {
      name: "an SVG gradient reference whose id reads as hex",
      code: '<Path fill="url(#fade)" />;',
      filename: otherFile,
      options,
    },
    {
      name: "a subpath import",
      code: 'import { scrim } from "#add/scrim";',
      filename: otherFile,
      options,
    },
    {
      name: "a colour in a comment",
      code: "// The accent was #3c4f76 before the theme.\nconst style = {};",
      filename: otherFile,
      options,
    },
    {
      name: "a colour in JSX text",
      code: "<Text>#fff</Text>;",
      filename: otherFile,
      options,
    },
  ],
  invalid: [
    {
      name: "a hex in a style object",
      code: 'const style = { color: "#3c4f76" };',
      filename: otherFile,
      options,
      errors: errors("#3c4f76"),
    },
    {
      name: "an rgb() in a style object",
      code: 'const style = { backgroundColor: "rgb(0, 0, 0)" };',
      filename: otherFile,
      options,
      errors: errors("rgb()"),
    },
    {
      name: "a short hex",
      code: 'const style = { color: "#FFF" };',
      filename: otherFile,
      options,
      errors: errors("#FFF"),
    },
    {
      name: "a hex with alpha, four digits",
      code: 'const style = { color: "#0008" };',
      filename: otherFile,
      options,
      errors: errors("#0008"),
    },
    {
      name: "a hex with alpha, eight digits",
      code: 'const style = { color: "#00000080" };',
      filename: otherFile,
      options,
      errors: errors("#00000080"),
    },
    {
      name: "an rgba()",
      code: 'const style = { color: "rgba(0, 0, 0, 0.5)" };',
      filename: otherFile,
      options,
      errors: errors("rgba()"),
    },
    {
      name: "an rgb() whose alpha alone is a token",
      code: 'const style = { color: "rgb(0 0 0 / var(--opacity-scrim))" };',
      filename: otherFile,
      options,
      errors: errors("rgb()"),
    },
    {
      name: "an hsl()",
      code: 'const style = { color: "hsl(210 40% 30%)" };',
      filename: otherFile,
      options,
      errors: errors("hsl()"),
    },
    {
      name: "an hsla()",
      code: 'const style = { color: "hsla(210, 40%, 30%, 0.5)" };',
      filename: otherFile,
      options,
      errors: errors("hsla()"),
    },
    {
      name: "an hwb()",
      code: 'const style = { color: "hwb(210 10% 20%)" };',
      filename: otherFile,
      options,
      errors: errors("hwb()"),
    },
    {
      name: "an oklch()",
      code: 'const style = { color: "oklch(0.43 0.07 263.87)" };',
      filename: otherFile,
      options,
      errors: errors("oklch()"),
    },
    {
      name: "an SVG fill",
      code: '<Path fill="#3c4f76" />;',
      filename: otherFile,
      options,
      errors: errors("#3c4f76"),
    },
    {
      name: "a JSX prop in braces",
      code: '<ActivityIndicator color={"#fff"} />;',
      filename: otherFile,
      options,
      errors: errors("#fff"),
    },
    {
      name: "an arbitrary class value",
      code: '<View className="rounded-lg bg-[#3c4f76]" />;',
      filename: otherFile,
      options,
      errors: errors("#3c4f76"),
    },
    {
      name: "an rgba() in an arbitrary class value",
      code: '<View className="shadow-[0_2px_6px_rgba(0,0,0,0.04)]" />;',
      filename: otherFile,
      options,
      errors: errors("rgba()"),
    },
    {
      name: "a hex inside a shadow",
      code: 'const style = { boxShadow: "0 0 4px #000" };',
      filename: otherFile,
      options,
      errors: errors("#000"),
    },
    {
      name: "a hex inside a gradient",
      code: 'const style = { experimental_backgroundImage: "linear-gradient(#fff, #000)" };',
      filename: otherFile,
      options,
      errors: errors("#fff"),
    },
    {
      name: "an rgba() in a template",
      code: "const scrim = (alpha: number) => `rgba(0, 0, 0, ${alpha})`;",
      filename: otherFile,
      options,
      errors: errors("rgba()"),
    },
    {
      name: "a hex in a template after an expression",
      code: "const border = (width: number) => `${width}px solid #ddd`;",
      filename: otherFile,
      options,
      errors: errors("#ddd"),
    },
    {
      name: "a hex in a constant",
      code: 'const ACCENT = "#3c4f76";',
      filename: otherFile,
      options,
      errors: errors("#3c4f76"),
    },
    {
      name: "a hex in a file beside the palette",
      code: 'export const accent = "#3c4f76";',
      filename: "src/theme/palette-dark.ts",
      options,
      errors: errors("#3c4f76"),
    },
    {
      name: "each string with a colour",
      code: 'const style = { color: "#fff", borderColor: "rgb(0, 0, 0)" };',
      filename: otherFile,
      options,
      errors: [...errors("#fff"), ...errors("rgb()")],
    },
    {
      name: "a hex with no palette set",
      code: 'const style = { color: "#3c4f76" };',
      filename: palette,
      errors: errorsWithoutPalette("#3c4f76"),
    },
    {
      name: "an rgb() with no palette set",
      code: 'const style = { color: "rgb(0, 0, 0)" };',
      filename: otherFile,
      errors: errorsWithoutPalette("rgb()"),
    },
  ],
});
