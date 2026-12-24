---
"@byarcadia-app/ui": patch
---

Above the default text size `Button` grows with a label that wraps. At HeroUI's fixed height iOS drops the lines it has no room for, so a label of two lines shows its first line alone.

- A label of one line keeps HeroUI's height below the accessibility text sizes, and at the default size nothing changes.
- Below the accessibility sizes a button that sets its own height, by class or in `style`, stays as it is. At them a height class shorter than HeroUI's own stops at HeroUI's.
- In a row with no `items-*` class a grown button stretches to the row's height, so give such a row `items-center`.

Nothing breaks: no export or prop changes.
