---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-design` looks at real rivals in the App Store before it plans the three directions of a new app.

- **The rivals.** The agent finds six to nine apps that do the same job through Apple's public search, opens their store pictures, and writes down the usual screens, the ideas already taken and the strongest look. A screen no picture shows is "not seen". With no network, the page says the usual screens are from memory.
- **The comparison.** The fresh agent gets the rivals' pictures too, and names the closest rival of each screen, and in what it is close.
- **The pick.** Beside each direction the dev reads what a rival already has of it, and the recommendation says why the direction still wins.
- The pictures belong to their makers: they stay in a temporary folder, out of every repository, issue and pull request.

Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. An app that has its direction keeps it.
