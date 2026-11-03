# @byarcadia-app/locale-keys

A command that fails on a locale key no code in an app's `src/` reads. A key outlives the screen or
the text that read it: it stays in every bundle, it is translated again with each language, and
nothing flags it. `i18next-cli extract` cannot find such keys. It counts only the `t()` calls it
reads whole, and deletes every key a template reaches, such as
``t(`onboarding.paths.${id}.title`)``. `locale-keys` reads each literal and template in the code,
and only reports.

The command comes from Grateful Me's `scripts/check-locale-keys.mjs` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a).
Grateful Me keeps its own copy.

## Setup

1. The app keeps its bundles as `src/localization/<language>/<namespace>.json`, as the `i18n`
   Package's Setup imports them, and its code as `.ts` and `.tsx` files under `src/`.
2. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/locale-keys
   ```

3. Add a script, and run it wherever the app runs its checks: CI, a pre-push hook.

   ```jsonc
   // package.json
   {
     "scripts": {
       "keys:check": "locale-keys",
     },
   }
   ```

## Usage

`locale-keys` works on the app in its working directory, as a package script runs it. It takes no
arguments: given one, it prints its usage and exits 2. It exits 0 when code reads every key, and 1
with a message otherwise:

- **A key nothing reads.** It names the key and each bundle that holds it. Delete the key as text
  in each bundle, so the rest of the file keeps its formatting; a JSON round-trip rewrites it all.
- **A key built at runtime that it reports anyway.** Its template does not start with a fixed
  segment. Write `` `knowledge.exercises.${id}.name` ``, never `` `${prefix}.name` ``.
- **No bundle under `src/localization`**, a bundle that is not JSON, or one that holds anything but
  text and nested keys. It names the file, and the key that holds a value that is not text.
- **A source file that does not parse.** It names the file: a literal in it could read any key.

## What counts as a read

- **A string literal that equals the key** anywhere in the code: a `t()` call, a JSX attribute, an
  object, a type. A literal that only looks like a key keeps that key, so the command can miss an
  unread key but never reports a read one.
- **A literal that equals the key's plural base.** i18next reads `items_one` and `items_other` for
  `t("items", { count })`; the suffixes are `_zero`, `_one`, `_two`, `_few`, `_many` and `_other`.
- **A template that starts with a fixed segment.** `` `onboarding.paths.${id}.title` `` reads each
  `onboarding.paths.<any>.title`. A template that starts with an expression, `` `${prefix}.name` ``,
  could build any key, so it reads none.
- **Not** a comment, JSX text, or a `.d.ts` file: a declaration reads nothing at runtime, and the
  types `i18next-cli types` writes name every key.

It checks every bundle on disk, whether `init` loads it or not: a key dead in `en` comes back with
a language that still holds it.

## What it leaves to the app

- **Deleting a key.** The command never edits a bundle.
- **Namespaces.** A key matches by its path inside its bundle, as `t("home.title")` reads it under
  `useTranslation` of its namespace. A literal that prefixes the namespace, `"settings:home.title"`,
  reads no key.

## Versions

It parses the code with `oxc-parser` 0.156.0. On Grateful Me's `src/` at `2776e74`, it reads the
same 3796 keys in 4 bundles, through the same 92 templates, as Grateful Me's script. Its tests run
on Node 24.
