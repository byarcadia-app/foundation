import { resolve } from "node:path";

import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { loadedModule } from "#src/shared/module-source.ts";
import { isStringLiteral } from "#src/shared/syntax.ts";

// A hex of 3, 4, 6 or 8 digits, or a lower-case colour function that opens on no `var()`. A letter
// or digit beside it makes it part of a word, as in `/page#add`; `&#` is an entity, `url(#` an id.
const RAW_COLOR =
  /(?<![\dA-Za-z&#])(?:(?<!url\()#(?<hex>[\dA-Fa-f]{8}|[\dA-Fa-f]{6}|[\dA-Fa-f]{3,4})(?![\dA-Za-z])|(?<fn>rgba?|hsla?|hwb|lab|lch|oklab|oklch)\((?!\s*var\())/;

type PaletteOption = {
  palette?: string;
};

// oxlint checks the option against `schema` and merges in `defaultOptions` first; this only narrows.
function isPaletteOption(value: unknown): value is PaletteOption {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("palette" in value) || typeof value.palette === "string")
  );
}

// The colour as the message names it: the hex as written, or the function as `rgb()`.
function firstRawColor(text: string): string | null {
  const groups = RAW_COLOR.exec(text)?.groups;
  if (groups === undefined) {
    return null;
  }

  return groups.hex === undefined ? `${groups.fn}()` : `#${groups.hex}`;
}

export const noRawColorRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a raw colour, a hex or a colour function, outside the app's palette file.",
    },
    messages: {
      rawColorOutsidePalette:
        "`{{color}}` is a raw colour. It skips the theme, so it does not follow the light and dark themes and no contrast check per theme covers it. Use a theme token, a class or a CSS variable, or a colour exported from `{{palette}}`, the one file that writes raw colours.",
      rawColor:
        "`{{color}}` is a raw colour. It skips the theme, so it does not follow the light and dark themes and no contrast check per theme covers it. Use a theme token, a class or a CSS variable. Name the one file that writes raw colours in the rule's `palette` option.",
    },
    schema: [
      {
        type: "object",
        properties: {
          palette: { type: "string", minLength: 1 },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
  },
  createOnce(context) {
    let palette: string | undefined;

    function reportRawColor(node: ESTree.Node, text: string) {
      const color = firstRawColor(text);
      if (color === null) {
        return;
      }

      if (palette === undefined) {
        context.report({ node, messageId: "rawColor", data: { color } });
      } else {
        context.report({ node, messageId: "rawColorOutsidePalette", data: { color, palette } });
      }
    }

    return {
      // The palette is a path from the app's root, the directory lint runs in; the rule skips that file.
      before() {
        const [option] = context.options;
        palette = isPaletteOption(option) ? option.palette : undefined;

        return palette === undefined || resolve(context.cwd, palette) !== context.filename;
      },
      // A module path is no colour, though a subpath import such as `#add/scrim` reads as one.
      Literal(node) {
        if (!isStringLiteral(node) || loadedModule(node.parent) === node.value) {
          return;
        }

        reportRawColor(node, node.value);
      },
      // A space stands for each expression, so no colour token spans one.
      TemplateLiteral(node) {
        reportRawColor(
          node,
          node.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw).join(" "),
        );
      },
    };
  },
});
