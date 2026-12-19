# Letter sections

Part of the `byarcadia-app-search` skill. Read it to group an ordered list under first letters.

## letterOf and sectionsByLetter

`letterOf(text)` returns the folded first letter of `text` in upper case, so `Łódź` is `L`, and `#`
when that first character is not a letter: a digit, a symbol, a space or an empty text.

`sectionsByLetter(items, letter)` splits `items` into `LetterSection<T>[]`, one `{ letter, data }`
per letter, where `letter(item)` returns the text whose first letter files the item.

- It never sorts: pass `items` already in order. Sections come in the order each letter first
  appears, and so do the items inside one.
- `ß` folds to `ss`, so `Straße` files under `S`. A letter outside Latin, such as `Ж`, files under
  itself.

```ts
sectionsByLetter(["Ala", "Łódź", "Adam", "9 lives"], (name) => name);
// [{ letter: "A", data: ["Ala", "Adam"] }, { letter: "L", data: ["Łódź"] }, { letter: "#", data: ["9 lives"] }]
```
