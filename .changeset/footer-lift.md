---
"@byarcadia-app/ui": patch
---

The footer of a `ScreenLayout` lifts only while the keyboard has a height. After iPhone Duo folded or
unfolded under an open sheet, it could stay lifted with no keyboard on the screen: its last line was
cut, and it stood on another ground. Nothing breaks.
