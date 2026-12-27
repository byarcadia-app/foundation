---
status: accepted
---

# The rating prompt asks early, and leaves the yearly cap to iOS

`store-review` asks a second time 3 days after the first ask, a third time 7 days later, then every 30 days, and each ask waits until the person has opened the app on `daysOpened.count` new days. With the advised count of 2, the earliest asks fall on day 2, 5 and 12. Most people leave a consumer app within its first month, so an ask spread over the year reaches almost no one, and iOS shows the prompt at most three times in 365 days whatever the app does.

The Package keeps no yearly cap. iOS never says whether a prompt showed, so a cap counted in calls could stop after three that nobody saw; a call past the cap of iOS shows nothing and costs nothing.

`daysOpened` is required, so an app cannot ask on the day of the install by leaving an option out. Apple advises against asking during onboarding, and developers report rejections under guideline 5.6.3 for it.

No published measurement compares these gaps. This is a judgement from how fast people leave, and the ratings per day of the apps that use it are what can overturn it.

## Considered options

- **122 days apart**, three asks spread over the year. It never exceeds the cap of iOS, and the second ask comes when few of the people are left.
- **7 days apart**, on day 2, 9 and 16. It follows the Human Interface Guidelines, which advise "at least a week or two between requests". The first gap here is shorter than that advice, which is not a rule of App Review.
- **At every good moment, once a day.** It reaches the most people and shows three prompts in a row.
- **A schedule each app sets.** Each app would choose it again with no data to choose by.

## Consequences

- An event tracked in `onAsked` counts asks, not showings, so an app judges the schedule by its ratings in App Store Connect.
- On Android, Google Play may show nothing for an ask that follows another within a month.
