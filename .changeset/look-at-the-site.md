---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-release` has a step for the app's site before a version goes to App Review.

- **The look.** The dev runs `/byarcadia-app-website-sync` in the site's repository, the privacy policy first. The step is done once each claim it finds is corrected or waived and the privacy policy matches the App Privacy answers. Nothing else starts the sync, so the list of what is left before a release names it.
- **The numbers.** The site is step 11. The build, the store status and the list by hand are steps 12 to 14.
- An app with no site skips the step.

Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump. Add the step to a release issue that is already open.
