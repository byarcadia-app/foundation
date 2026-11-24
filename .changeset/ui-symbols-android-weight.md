---
"@byarcadia-app/ui": patch
---

`SymbolsModule` takes expo-symbols 58's module, so `symbols={Symbols}` with `import * as Symbols from "expo-symbols"` typechecks with no cast. `SymbolViewProps`' `weight` types its Android weight as expo-symbols' `AndroidSymbolWeight`, a `{ name, font }` font object, where it took a `string`. It breaks no app: no expo-symbols the Package supports, 58 on, types that weight as a `string`, so no real module fit the `string`.
