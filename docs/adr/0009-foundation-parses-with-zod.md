---
status: accepted
---

# Foundation parses with zod, never by hand

A Package parses what crosses a boundary into it with a zod schema: a value read back from storage, a payload from a vendor SDK, a deep link's params, JSON from the network. A Tool parses the JSON it reads the same way: a `package.json`, a catalogue file, a config. A hand-written run of `typeof` and `in` checks narrows the fields it names and lets the rest through on trust. A schema is also the value's type, so the check and the type cannot drift apart, and `safeParse` returns a failure as a value the Package turns into a default or an error. The hand-written guards in `tools/new-package` and `tools/api-report` show it: each narrows only the fields it names, so a manifest or a catalogue with a wrong shape elsewhere passes as the type it claims. `bundle-check`, `catalog-check` and `locale-keys` already parse their JSON with schemas. Grateful Me already parses this way: `parseJsonValue` decodes its stored JSON with a schema, and its environment, backup file and analytics payloads go through zod schemas too.

## Considered options

- **Parse by hand, with type predicates.** No dependency, but each Package writes its own checks, and nothing ties a predicate to the type it claims.
- **Standard Schema**, any library that implements it. A Package would accept valibot or ArkType as well, at the cost of typing and testing against an interface Daylight Arc, the Source App, does not need: it already uses zod.

## Consequences

- zod is a peer of each Package that parses, and the build never bundles it (`pack.base.ts`), so an app and its Packages share one copy. Package code that takes the app's schemas imports from `zod/v4/core`, as zod's guide for library authors asks, and reads them through `$ZodType`. A Package that builds its own schemas, as `analytics` builds its allowlist, builds them with `zod/mini`, the smallest public API that can.
- `storage` parses each stored value with its entry's schema, and a value the schema rejects reads as the entry's default. A write the schema refuses throws at the write, so a bad value never reaches the store to be lost on the next read.
- A Tool builds its schemas with `zod/mini`, as `bundle-check`, `catalog-check` and `locale-keys` do.
- `anti-slop/no-runtime-typeof` stays on, with `allowInTypeGuards`. A type predicate stays where code narrows a value and keeps nothing of it, such as `payments` reading the one `code` of what a purchase throws to spot RevenueCat's cancellation. Data a Package keeps, returns or hands on goes through a schema.
