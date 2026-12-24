---
"@byarcadia-app/ui": minor
---

`QueryScreenState` picks what a screen that reads data shows from its query result, such as TanStack Query's: the content, or the Screen State. It does not compile without its `loading`, `empty` and `failed` forms. A failed refresh keeps the data on the screen with a small notice, which a list places itself under `noticePlacement="content"`, a failed first read offers `retry`, and `loading` appears only after 300 ms. A test that fakes `heroui-native` and renders it adds `Alert`. Nothing breaks.
