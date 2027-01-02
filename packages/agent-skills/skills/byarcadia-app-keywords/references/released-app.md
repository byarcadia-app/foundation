# Look at a released app

Part of the `byarcadia-app-keywords` skill, on the dev's request. It reports and proposes, and changes
no listing. An app Applyra does not track yet takes step 15 of `byarcadia-app-release` first.

Answer with what the request asks of these, all four when it asks how the app does:

| question                      | from                                              |
| ----------------------------- | ------------------------------------------------- |
| how the tracked keywords rank | `list_keywords`, `get_keyword_rank_history`       |
| what the listing lacks        | `get_aso_health`                                  |
| how the competitors compare   | `list_competitors`                                |
| what a listing change did     | `compare_events`, with 14 or 30 days on each side |

A comparison needs a note on the day of the change: `add_note`, once the dev agrees, also for a change
that is already live and has none. The launch has no "before", so the first comparison is of the first
change after it.

Done when each question asked has its answer, or why there is none yet, and each proposal stands
beside the number it rests on.
