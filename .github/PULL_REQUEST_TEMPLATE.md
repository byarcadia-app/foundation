<!-- LEDE — one paragraph, at most 4 sentences. Why now: the problem this change answers.
     Present tense, as if the branch had always looked this way. No file list, no history, no
     "previously / now" — what changed since the last review goes in the chat.
     e.g. "An agent that opens a file in a Package has no map to its part and the doc that explains it.
     `.ai/primitives.json` is that map, and the `primitives` Check holds it true." -->

## What changes

<!-- One to four bullets, one per unit of work, at most two lines each. Lead with the `path` or the
     **script**, then what it does. Nothing the diff already says, nothing merely planned.
     e.g.
     - `.ai/primitives.json` — maps each file under `packages/` and `tools/` to the Primitive that owns it and its docs.
     - `AGENTS.md` — a Task Router row sends an agent to the catalogue, as `agents-map` requires. -->

## How it flows

<!-- OPTIONAL — one small mermaid diagram, ten nodes at most, and only when the change moves a flow,
     a sequence or a state machine AND the picture beats the prose. Otherwise delete this section,
     heading included. No prose around it; the diagram stands alone. A fenced `mermaid` block
     holding something like:
         flowchart LR
           check[pnpm check] ==> steps[Steps, in order] ==> checks[Checks]
     Inside this comment the arrows are thick (==>), since a thin one would close the comment. -->

## Test plan

<!-- What was RUN and what it said — the command and its verdict, never an intention. A bug fix
     names its regression test. Whatever is left to do by hand goes last, marked "by hand".
     e.g.
     - `pnpm check` — pass
     - `pnpm exec dw-sdlc primitives --paths <file>` — names the expected Primitive and its docs
     - by hand: added a Package with no Primitive, the Gate failed on each of its files -->

## Risk

<!-- One line: what breaks if this is wrong, and the way back. Always filled — "None, docs only."
     is a real answer and the usual one. -->

## Follow-up

<!-- OPTIONAL — one bullet per thing this change leaves undone, each with the issue it is filed as
     (#123). Otherwise delete this section, heading included. -->
