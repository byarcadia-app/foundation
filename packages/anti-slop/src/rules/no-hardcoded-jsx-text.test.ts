import { RuleTester } from "oxlint/plugins-dev";

import { noHardcodedJsxTextRule } from "./no-hardcoded-jsx-text.ts";

function copy(...texts: string[]) {
  return texts.map((text) => ({ messageId: "hardcodedJsxText", data: { text } }));
}

new RuleTester().run("no-hardcoded-jsx-text", noHardcodedJsxTextRule, {
  valid: [
    { name: "a translation", code: '<Text>{t("today.title")}</Text>' },
    { name: "a bare number", code: "<Text>42</Text>" },
    { name: "a separator with no letter", code: "<Text>·</Text>" },
    { name: "an attribute string", code: '<Icon name="star" className="p-4" />' },
    { name: "an attribute expression", code: '<Icon name={"star"} />' },
    { name: "the spacer", code: '<Text>{count}{" "}{unit}</Text>' },
    { name: "a template with no fixed words", code: "<Text>{`${count}`}</Text>" },
    {
      name: "a string returned from a callback is not this element's copy",
      code: '<Text>{items.map(() => "x")}</Text>',
    },
  ],
  invalid: [
    { name: "text between tags", code: "<Text>Hello</Text>", errors: copy("Hello") },
    { name: "text in a fragment", code: "<>Zapisz</>", errors: copy("Zapisz") },
    { name: "a non-Latin script", code: "<Text>日本</Text>", errors: copy("日本") },
    { name: "a string in braces", code: '<Text>{"Cześć"}</Text>', errors: copy("Cześć") },
    {
      name: "both sides of a conditional",
      code: '<Text>{done ? "Gotowe" : "Jeszcze nie"}</Text>',
      errors: copy("Gotowe", "Jeszcze nie"),
    },
    { name: "a logical expression", code: '<Text>{name && "Witaj"}</Text>', errors: copy("Witaj") },
    { name: "a template's fixed half", code: "<Text>{`Hi ${name}`}</Text>", errors: copy("Hi") },
    {
      name: "a concatenation, reported once",
      code: '<Text>{"Dzień " + day + " temu"}</Text>',
      errors: copy("Dzień temu"),
    },
  ],
});
