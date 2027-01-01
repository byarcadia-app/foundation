---
status: accepted
---

# A copy in the person's iCloud stands apart from database and data-export

An app that keeps its data on the device loses it with the device, and deleting the app deletes its file: the iPhone's own backup does not bring it back into an app installed again. The `backup` Package keeps copies of the app's SQLite file in the person's own iCloud and brings one back in place of the data. It is a Package of its own, beside `database` and `data-export`, and it writes to iCloud alone. It departs from ADR 0013, which takes units from the Source App alone: the code ran on iPhones in another Consumer App, and the next app would otherwise write it again.

## Why apart from `database`

`database` is the connection every app with tables runs. A copy in iCloud is a choice: it brings a native module, an entitlement, a container in the Apple Developer account and texts for the privacy policy. An app that keeps nothing worth a copy takes none of them. ADR 0010 already kept a copy in iCloud out of `database`.

## Why apart from `data-export`

`data-export` writes a versioned JSON file that the person moves themselves, through the share sheet, and that the app parses with its zod schemas and merges. A copy in iCloud is the whole SQLite file, made in the background with no step of the person's, read back through the app's own migrations, and put in place of the data, never joined to it. The two share no format, no trigger and no way back.

## Why iCloud alone

- byArcadia's apps ship on iOS, and `ui` targets it. Every iPhone has an Apple account signed in, so the copy needs no sign-in, no account of byArcadia and no server, and byArcadia has no way to read it.
- The copy is a file in the app's own iCloud container, in the hidden app data, which react-native-cloud-storage reaches with one default scope.

## Considered options

- **A part of `database`.** Every app with tables would take the native module and the entitlement.
- **A part of `data-export`.** One JSON file the person moves, and merges: no copy after each change, and no undo.
- **CloudKit's private database.** Records with a schema of their own, kept in step with the app's tables by hand; the Package copies a file.
- **iCloud's key-value store.** It holds 1 MB, and a database of weeks passes that.
- **Google Drive**, which react-native-cloud-storage also reaches. It asks for a sign-in on iOS, and no app of byArcadia runs on Android yet.
- **A server of byArcadia.** An account, a server to run, and data byArcadia could read.
- **Sync between devices.** It needs a rule for two changes of one row; a copy brought back serves a reinstall and a new iPhone without one.

## Consequences

- `backup` knows no table by name. The app names the tables whose rows stay on the device and deletes the rows that must not leave it; its `prepare` runs its migrations on a copy before the copy replaces the data.
- `backup` lets nothing leave the device before the person's "OK" to a notice, or their yes to a question where the data is sensitive. The app passes that answer on, and never turns the copies on by itself; a copy the person brings back is a yes too.
- `backup` holds no words and asks nobody. Each app decides whether its data takes the notice or the question, when it shows, what "Delete all data" does to the copies and what its privacy texts say, and the Package skill lists these.
- `backup`'s copy is a contract: its name, `backup_<createdAt>_<installId>_<schemaVersion>.db`, and its format, a SQLite file with Drizzle's `__drizzle_migrations`. Each version reads every copy an earlier one wrote, and its tests read copies the code it came from wrote.
- `backup` saves no copy while the app's tables hold no row: a new install would put an empty copy over the one worth bringing back. An app whose default rows are not the person's gives its own answer.
- `backup` over a database file that did not open throws nothing as the app loads, and saves, restores and deletes nothing on its own, so the error screen of `database`'s gate shows and what a restore kept stays.
- `backup` keeps the last two copies of each install and never deletes the copy of another install on its own; `deleteAll` deletes those of every install.
- `backup` runs on iOS alone. An app on Android takes a decision of its own first: react-native-cloud-storage's default there is Google Drive.
