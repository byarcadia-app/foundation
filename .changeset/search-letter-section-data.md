---
"@byarcadia-app/search": minor
---

Breaking: `LetterSection<T>` holds its rows in `data`, not `items`, so `sectionsByLetter` output is a React Native `SectionList` section as it stands. Read `section.data` where you read `section.items`.
