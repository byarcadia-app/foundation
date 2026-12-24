---
name: byarcadia-app-feedback
description: "@byarcadia-app/agent-skills: takes the dev's rough list of remarks about a byArcadia app, with or without images, to tickets, and after the merge to a verdict on each remark. Use when the dev pastes several remarks, screenshots or notes from trying the app, in any language and however rough, even with no word on what to do with them; and when the dev asks whether the remarks of an earlier round are fixed. Not for one correction to make right now: `byarcadia-app-design` covers it."
---

# Feedback: from remarks to verdicts

A **round** is one list of remarks. It lives as one issue in the app's tracker, the **round issue**,
because the verdict comes sessions later, when this conversation is gone. A **Board** is the drawn
design of a screen.

Two moments start this skill:

- the dev hands over remarks: go from step 1 to step 5;
- the tickets of a round are merged: go to [The verdict](#the-verdict).

Until the dev starts a ticket, a round changes no code and no Board: what it decides lands in the
issues, and the terms and decision records `domain-modeling` writes are committed as the app's
workflow doc says. The app's `AGENTS.md` routes to its spec, its Boards, its design rules, its issue
tracker, its triage labels and its simulator doc.

## 1. The list

Split the message into remarks, one problem each, and show the dev the list before anything else:

| #   | remark | screen and state | Board |
| --- | ------ | ---------------- | ----- |

- A sentence with two problems is two remarks. A remark made twice is one.
- Keep the dev's meaning, and add what an image shows: the screen, the element, and what is wrong
  with it. An image pasted here reaches neither the tracker nor the next agent, so the words have to
  do without it.
- The Board is its file in the app's copy of the Boards. Say "state not drawn" when it draws the
  screen without that state, and "none" when no Board draws the screen.
- Mark a screen you guessed with "?".

The numbers stay for the whole round. Go on without waiting: the dev corrects the list when it is
wrong.

The step is done when every sentence and every image of the message is in a row.

## 2. Research

Find out for each remark, by reading and running rather than by asking. A remark on how something
looks or moves is reproduced on the simulator, with a screenshot, or marked "not reproduced" with the
reason:

- **the cause**, in the code, with its file and line;
- **what was decided**: what the Board, the spec, the decision records, `byarcadia-app-design` and
  the app's exceptions say. A remark is then a defect of the code, a defect of the Board, a change of
  a decision, or **not there**: the current build already does what the dev asks. For that one, ask
  in step 3 which build and screen they saw;
- **the other screens**: look for the same problem on every other screen of the app, by its cause and
  by how it looks, and name each screen that has it;
- **where it holds**: in this app alone, in every app, or in both. A cause inside an
  `@byarcadia-app/*` Package, and a rule the next app would need too, hold in every app; what this
  app still has to change, the bump to the fixed Package included, is its own half.

Report by number: the cause, the other screens, and what you propose. The step is done when every
number has all three, and "none" in the other screens means you looked at each.

## 3. Questions

What research leaves open is the dev's to decide: a look with two good answers, a remark that goes
against a decision, two remarks that pull apart, a Screen State no one decided. Call the Skill tool
for `grilling` and for `domain-modeling`, and ask only that, by the number of the remark. With those
questions, ask once whether the proposals for the other numbers stand.

The step is done when the dev has confirmed what happens to every remark.

## 4. The round issue

With that confirmed, record it:

1. **What holds in every app** becomes an issue in Foundation labelled `needs-triage`, the way
   `byarcadia-app-design` says under "When the dev corrects a design". Foundation is public: state
   the rule or the defect, its reason and the class of screen, and leave out the app's name, words,
   data and images.
2. **The round issue** goes to the app's tracker, labelled `ready-for-agent`. Its body holds, for
   each remark, its number, the remark in words, the screens and states it holds on, the Board, the
   cause, what was decided, and **what a screenshot shows once it is fixed**. Where no screenshot can
   show it, such as a haptic or a print on paper, write the step the dev does by hand instead. A
   remark that went to Foundation links its issue and says what the app's half is. One the dev
   dropped says so, and so does one that was not there after all. The body ends with the
   rules for its tickets, below, since a later session cuts or builds them from this issue alone.

```md
## Rules for the tickets

- A ticket names the numbers of the remarks it settles, and every remark still open here is in one.
- Remarks with one cause share a ticket, which covers every screen listed for them.
- A ticket that changes how a screen looks changes its Board and the code in one pull request, with
  the spec where it says otherwise. A new rule or exception of this app joins its design rules there.
- The app's half of a remark filed in Foundation is a ticket blocked by that issue. Its first
  criterion is that the app installs the released Package with the fix: until that release is on npm,
  the ticket does not start, even when the issue is closed.
```

The step is done when every number of the list stands in the round issue.

## 5. Hand over

`/to-tickets` is the dev's to start. End with the commands, in order, with the number of the round
issue filled in:

1. `/to-tickets <round issue>` cuts the tickets;
2. `/implement <ticket>`, in a fresh session, builds each;
3. after the merges, "check the remarks of `<round issue>`" brings the verdict.

## The verdict

Whoever built a fix sees the fix, not the screen, so a fresh agent judges it.

1. Read the round issue and its tickets. A remark whose ticket is not merged waits, and so does one
   whose app half needs a Foundation fix the app has not installed: list both as waiting.
2. Have the merged main branch running on the simulator, as the app's simulator doc says.
3. Start one subagent with a fresh context. From the round issue give it, for each remark to judge,
   the remark, its screens and states, its Board and what a screenshot shows once it is fixed; then
   the simulator doc and a folder for screenshots outside the repository. Leave out the causes, the
   tickets, the diffs and what you believe. Ask it to open every screen and state listed for each
   remark, take a screenshot of it, compare it with the remark and the Board, name any state it could
   not reach, and answer with one verdict and the screenshots behind it:

   | verdict   | when                                                             |
   | --------- | ---------------------------------------------------------------- |
   | fixed     | every screen listed shows what the round issue asks for          |
   | partly    | some of it shows, or only some of the screens show it            |
   | not fixed | the problem is still there, or something new stands in its place |

4. Open the screenshots yourself: a verdict no screenshot shows goes back to the agent. A remark with
   a step by hand, or with a state the agent could not reach, takes its verdict from the dev: list
   the step to do.
5. Show the dev every remark of the round by its number, with its verdict, its screenshots and, where
   it is not "fixed", what is left. A dropped, waiting or Foundation remark shows that in place of a
   verdict. Comment the same table on the round issue, with the screenshots in words.

When every remark is fixed, dropped, or filed in Foundation with no half left in the app, close the
round issue. Otherwise it stays open, and `/to-tickets <round issue>` cuts tickets for what is partly
or not fixed.
