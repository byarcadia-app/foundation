---
"@byarcadia-app/ui": minor
---

`ScrollHeader` takes an optional `titleArrivalOffset`: the scroll at which its title starts to arrive, such as the bottom edge of the screen's own large title, measured from the top of the content under the band. The title then arrives over the 56 pt after it, rising 8 pt, and takes a tap and reaches VoiceOver from 28 pt past it, so it comes in once the large title is under the band, as an iOS large title hands over to the inline one. The band's own fade takes no offset. A `titleArrivalOffset` that is negative, `NaN` or infinite throws `ScrollHeader's titleArrivalOffset is …` on the render that passes it.

The change breaks no app: without `titleArrivalOffset` the title arrives as on 0.7.0. Three things reach an app without a line of its own. The title grows with Dynamic Type up to 1.3 times, as an iOS inline navigation title, so it keeps clear of the row's buttons at the largest sizes. As text the title is a heading, so the Headings rotor finds it while the screen hides its large title; as a button it stays a button. `onTitleArrivedChange` hears `false` as a title that holds the large title is removed, and `true` as a title returns past the threshold or a new `titleArrivalOffset` moves the threshold across the scroll, so a screen that drops its title for a while, such as during a search, knows who holds the large title.
