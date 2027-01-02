---
name: byarcadia-app-keywords
description: "App Store keywords and listings with Applyra. Use for whether an idea or niche has demand, who its competitors are, which keywords a listing aims at, comparing keywords, ideas or markets, any other App Store keyword research, proposing a new app's name, subtitle and keyword field, and how a released app ranks or what a listing change did. Not for the description or a review of words: that is byarcadia-app-copy."
---

# App Store keywords

Applyra is the one source for keyword data, through its MCP server, `applyra`.

A **Reading** is the traffic and the difficulty of a keyword from one tool, store, country and day.
Write it as `traffic/difficulty` with the tool, the country and the date, such as
`52/31, Applyra, US, <date>`.

A **Diamond** is a keyword with traffic >= 40 and difficulty <= 40. Both thresholds are a proposal
until the first research round tests them: say so wherever a decision rests on them.

| the request                                                 | do                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| research an idea, a niche or a keyword, or compare some     | [Research](#research)                                              |
| propose the listing of a new app: name, subtitle, keywords  | [`references/listing-proposal.md`](references/listing-proposal.md) |
| look at a released app: ranks, audit, competitors, a change | [`references/released-app.md`](references/released-app.md)         |

## Research

It runs as often as the dev asks, also for a niche with no app. With no market named, ask which.

1. **Reuse.** The plan allows 10,000 API requests a month, so look at `list_keyword_inspections` and
   `list_niche_analyses` before asking for the same thing again.
2. **Find candidates** in each country the question covers, in its language: from the words of the
   idea, from `run_autocomplete`, and from the related keywords of an inspection. `run_niche_analysis`
   is for finding ideas: its opportunity score stays out of every score of ours, and the numbers a
   document cites come from `inspect_keyword`.
3. **Read** each candidate with `inspect_keyword`. Judge it by traffic and difficulty, and leave out
   the KEI it returns: that is traffic divided by difficulty, so a keyword with almost no traffic can
   read "excellent".
4. **Prove demand** for each keyword that carries a decision about an app, such as whether to build
   it or what its name aims at. A Reading is not enough: add second evidence from Google Trends or
   the number of ratings of the leaders, and say what it shows, also when it speaks against the
   Reading. App Store autocomplete is none: Applyra [reads traffic from
   it](https://www.applyra.io/docs/concepts/traffic-score). The other keywords of a list need none.
5. **Name the competitors**: the apps that rank for the keywords that matter, and what `top_charts`
   shows of the niche's category, where a chart says something about it.
6. **Report** a table of Readings with the Diamonds marked, the second evidence beside each keyword
   that carries a decision, and the competitors. Write it into [the research file](#the-research-file).

Done when every candidate has a dated Reading in every country asked about, every keyword that
carries a decision names its second evidence, the keywords that matter name their competitors, and
the research file holds it all.

## The research file

In an app, research goes to `store/research/<date>-applyra.md`: the Readings, the competitors, and
after a listing proposal its variants and the drafts of the other Locales, each with its scores and
simulation id, the pick for every Locale, the second name and why. With no
repository for the app yet, it goes where the repository you work in keeps its research.

## Readings of another tool

A table or a ranking holds the Readings of one tool. Older documents hold Readings of another tool:
they stay as they are. To compare an old idea with a new one, read the keywords of the old one again
in Applyra.

## When the server does not answer

A repository declares the server in its committed `.mcp.json`, with the entry of
[the Starter's](https://github.com/byarcadia-app/foundation/blob/main/starter/.mcp.json).

- The server reads `APPLYRA_API_KEY` from the shell of the dev. Ask the dev to set it there: the key
  goes into no file of a repository.
- `CONNECTION_CLOSED` is what a pinned version younger than 7 days gives, since `pnpm dlx` refuses
  it. Pin one at least 7 days old.
