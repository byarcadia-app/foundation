---
status: accepted
---

# An app tells people that it counts usage, and does not ask

The switch of `analytics` is on by default, and the app says so in one line on a page of its introduction, with a link to its privacy policy, and beside the switch in Settings. The line stands on the first page unless the app picks a later one. What is counted is small by construction: only the events and props of the app's registry, on a random id of the install, with no account, no content, no session replay and no advertising.

A question in the introduction stands between a person and the app they came to try, before they know what it is worth to them. A sentence only in the policy is one that few people read.

## Considered options

- **Ask first**, with the switch off until a yes. A notice is not consent, so an app whose owner wants consent does this, and the Package needs no change for it. As the default it leaves out most of what an app learns from its first days.
- **Ask on a card a few days later.** Nothing is counted in the introduction and on the first paywall, where an app learns the most.
- **The privacy policy alone.** It costs nothing on the screen, and people do not learn of it.

## Consequences

- An app that adds an SDK for advertising or attribution is outside this decision: such an SDK waits for the person's yes.
- An app that picks a later page accepts that a person who skips the introduction before that page does not see the notice there, and records the choice in an ADR of its own.
- `analytics` keeps its default and its API.
