# @byarcadia-app/skill-sections

The Gate's step that keeps each README section a Package's agent skill repeats in step with the
README. [A Package's agent skill](../../docs/contributing/adding-a-package.md#a-packages-agent-skill) says
what the skill holds and how a Package ships it.

The Tool is private and never packed: `pnpm skill-sections` runs `src/cli.ts` with Node, which strips
the types. It reads every Markdown file under `skills/` of each unit in `packages/*` and `tools/*`.

## Usage

```sh
pnpm skill-sections            # the check the Gate runs
pnpm skill-sections --update   # write each part from its README section
```

A part is a section of the unit's `README.md`, copied whole between two markers, each on its own
line. An empty pair is a part `--update` fills:

```md
<!-- README.md#errors -->
<!-- /README.md#errors -->
```

The anchor is GitHub's, and the section runs from its heading to the next heading of its level or
above. The check fails when:

- a part differs from its README section. Edit the README, then run `pnpm skill-sections --update`.
- the README has no heading with the part's anchor.
- no Primitive in `.ai/primitives.json` names `<unit>/README.md#<anchor>` among its docs, so a part
  repeats only a section the catalogue points to.
- a marker has no pair, as a mistyped one does.
