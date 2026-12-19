---
status: accepted
---

# A Package's docs live in Topic files of its Package skill, and the README points into them

Each export of a Package is documented once, in a Topic file of its Package skill: a file under `skills/byarcadia-app-<name>/references/` that covers one task of the app and the exports that task uses. The README is the entry page: what the Package does, how to install it and set it up, its errors, and an Exports table whose rows link to the Topic files.

The Package skill ships in the tarball, so it describes the version installed, and it is what the coding agent of a Consumer App reads. A README that documents every export serves a person on GitHub or npm, who scrolls past dozens of sections to find the setup, and it reaches the agent only as a copy in the skill. The docs live where they are read, so the copy is not needed.

Topic files are cut by task, not by export. An agent opens one file for the task at hand, and `SKILL.md`, the part it loads every time, stays small. Every Package with exports has Topic files, small ones included, so the README always links to the same kind of place.

Install, Peers, Setup and Errors stay in the README, and `SKILL.md` repeats them: a person needs them to judge the Package, and an agent needs them for every task. The Gate's `skill-sections` Check holds the two equal.

## Considered options

- **A `docs/` folder per Package that the skill copies.** A person finds it without opening a skill, but the same prose still ships twice, and `dw-sdlc` has to learn to copy from a source other than the README.
- **A slimmer README that stays the source.** Less to scroll past, with no new place to learn. Each section still has a copy in the skill, and nothing but restraint keeps the README from growing back into a manual.

## Consequences

- An export's docs are edited in one file, its Topic file, which holds no README markers. The README's Exports table gives the export one sentence and a link.
- A person who reads a Package on GitHub or npm follows one link to an export's docs. The links are relative, and `repository.directory` in the Package's `package.json` tells npm where they start.
- A section repeated in `SKILL.md` cannot link to a Topic file by a relative path, since the path differs between the two files; it names the file as plain text.
- The Primitive of a unit points at the Topic file that documents the unit. The Primitive of the Package itself points at the README's Install, Peers, Setup and Errors.
- A Topic file that grows too long is split by task.
