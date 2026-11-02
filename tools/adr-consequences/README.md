# @byarcadia-app/adr-consequences

The Gate's step that holds each bullet of an ADR's Consequences to one subject: one Package, or
all of them. A bullet that covers two Packages grows a clause with each Package it adds, and a
clause such as "on the same terms" sends the reader back to another Package.
[ADR consequences](../../docs/agents/domain.md#adr-consequences) states the rule.

The Tool is private and never packed: `pnpm adr-consequences` runs `src/cli.ts` with Node, which
strips the types. It reads each record in `docs/adr/`, a file named `<number>-<slug>.md`, and the
`package.json` of each Package in `packages/*`.

## Usage

```sh
pnpm adr-consequences   # the check the Gate runs
```

The check reads the bullets under a record's `## Consequences` heading, and skips fenced blocks. A
bullet goes on in an indented line, and in an unindented one right below its text. A Package is a
code span that holds its directory's name or its published name. It is the subject of a sentence,
or of a clause after a semicolon, that opens with it, and so is each Package a comma, `and` or `or`
joins to it there. The Package that opens a bullet is the bullet's subject, and a bullet that
opens with anything else is shared. The check fails a bullet in which another Package is a
subject, and prints the record, the bullet's line and the Packages. Give each Package a bullet
that opens with its name:

```md
- `store-review` takes `isAvailableAsync` and `requestReview` from the app.
- `reminders` takes the app's `expo-notifications` module whole.
```

It takes no argument and writes nothing.
