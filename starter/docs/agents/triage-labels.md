# Triage Labels

The engineering skills speak in five triage roles. Each role's label carries its name.

| Label             | Meaning                                  |
| ----------------- | ---------------------------------------- |
| `needs-triage`    | Maintainer needs to evaluate this issue  |
| `needs-info`      | Waiting on reporter for more information |
| `ready-for-agent` | Fully specified, ready for an AFK agent  |
| `ready-for-human` | Requires human implementation            |
| `wontfix`         | Will not be actioned                     |

A new repository holds only some of them: before the first issue, create each that `gh label list` does not show, with `gh label create <label>`.
