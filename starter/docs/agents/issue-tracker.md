# Issue tracker: GitHub

Issues and specs of this app live as GitHub issues of this repository. Use the `gh` CLI, which reads the repository from `git remote`.

## Conventions

- **Create**: `gh issue create --title "..." --body "..."`, a heredoc for a body of several lines.
- **Read**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List**: `gh issue list --state open --json number,title,body,labels,comments`, with `--label` and `--state`.
- **Sub-issue**: `gh issue create --parent <parent>`, or `gh issue edit <parent> --add-sub-issue <child>`.
- **Blocking**: native issue dependencies: `gh issue create --blocked-by <n>,<n>`, or `gh issue edit <child> --add-blocked-by <blocker>`.
- **Open blockers**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by`; 0 means startable.
- **Comment**: `gh issue comment <number> --body "..."`.
- **Label**: `gh issue edit <number> --add-label "..."` or `--remove-label "..."`.
- **Close**: comment first, then `gh issue close <number>`.

## Pull requests as a triage surface

**PRs as a request surface: no.** `/triage` reads this flag.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read**.

## Wayfinding operations

`/wayfinder` keeps a **map**, one issue labelled `wayfinder:map` that holds Notes, Decisions so far and Fog, with **child** issues as tickets.

- **Child**: a sub-issue of the map, labelled `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task`.
- **Frontier**: the map's open children with no open blocker and no assignee, first in map order.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: comment the answer, close the issue, then add its gist and link to the map's Decisions so far.
