# Sentry's options and the scrub

Part of the `byarcadia-app-error-reporting` skill. Read it to build the options of `Sentry.init`, or to tell what an event carries to Sentry.

## Contents

- [createSentryOptions](#createsentryoptions)
  - [The shared user](#the-shared-user)
  - [The scrub](#the-scrub)
  - [Quoted names](#quoted-names)
  - [What the scrub misses](#what-the-scrub-misses)
- [What the scrub keeps](#what-the-scrub-keeps)
- [What a native crash carries](#what-a-native-crash-carries)
  - [Native breadcrumbs](#native-breadcrumbs)

## createSentryOptions

| parameter                  | type                  |                                                   |
| -------------------------- | --------------------- | ------------------------------------------------- |
| `dsn`                      | `string \| undefined` | Sentry stays off without one                      |
| `environment`              | `string`              | the environment each event carries                |
| `keptBreadcrumbCategories` | `readonly string[]`   | the categories a breadcrumb needs to reach Sentry |

It returns `ReactNativeOptions` with:

| option                      | value                           | why                                                                |
| --------------------------- | ------------------------------- | ------------------------------------------------------------------ |
| `enabled`                   | `!__DEV__ && dsn !== undefined` | development logs instead of reporting                              |
| `enableNative`              | the same as `enabled`           | Android's native SDK does not read `enabled`, so it must not start |
| `enableMemoryIntrospection` | `false`                         | the memory near a crash can hold what a person wrote               |
| native breadcrumb options   | `false`, all seven              | see [Native breadcrumbs](#native-breadcrumbs)                      |
| `sampleRate`                | `1`                             | every error is sent                                                |
| `sendDefaultPii`            | unset, which is off             | integrations attach no personal data                               |
| `attachScreenshot`          | `false`                         | the screen shows what a person wrote                               |
| `attachViewHierarchy`       | `false`                         | the views on screen and their identifiers stay on the device       |
| `enableAutoSessionTracking` | `false`                         | only errors leave the device, so Sentry shows no crash-free rate   |
| `integrations`              | `SharedUser` and `NativeScope`  | one user for every install, and no dropped data on a native crash  |
| `beforeSend`                | the scrub                       | see below                                                          |
| `beforeBreadcrumb`          | the breadcrumb filter           | see below                                                          |

Every other option is the app's: spread the result into `Sentry.init` and add it. An app that sets
its own `beforeSend` or `beforeBreadcrumb` replaces the scrub, and one that sets its own
`integrations` replaces `SharedUser` and `NativeScope`. So an app adds an integration with
`Sentry.addIntegration`, after `Sentry.init`. One whose options the native SDK reads at its start,
such as mobile replay, goes in `integrations`, beside those of the options.

Both come on top of the SDK's default integrations, which stay. Below
`@sentry/react-native` 8.30.0 the app sets no function as `initialScope`: the SDK hands it to the
native one, and iOS crashes at launch.

### The shared user

To an event with no user, the Sentry SDK of iOS and of Android adds a random id it keeps for the
install, which ties together all the reports of one person. The options set the user `app` for every
install in its place: inside `Sentry.init` for JavaScript errors, and again once the native SDK has
started, for native crashes.

- Sentry counts one affected user for each issue: go by its number of events.
- A `Sentry.setUser` of the app replaces the shared user.
- With `enabled: false`, as in development, the SDK sets up no integration, so no user is set, and
  the native SDK does not start.
- A native crash right after the start of the native SDK, before it takes the user, can still carry
  the id.
- A native crash still carries an id in its contexts, which the options cannot take out:
  see [What a native crash carries](#what-a-native-crash-carries).

### The scrub

`beforeSend` changes each event of JavaScript before it leaves the device. A native crash never
passes it: see [What a native crash carries](#what-a-native-crash-carries).

- It strips the `params:` tail Drizzle appends to a failed query, from the message and from each
  exception value. The params are what a person wrote.
- It replaces the last segment of a `file://` or app-container path with `<file>`, in the message and
  in each exception value, causes included. A native file error quotes the path, and a file name can
  carry what a person wrote.
- It replaces a name in curly or angled quote marks with `<file>`, in the same places. A Cocoa file
  error quotes the file and its folder with no path: `You don’t have permission to save the file
  “<file>” in the folder “<file>”.` See [Quoted names](#quoted-names).
- It drops `extra`.
- It drops `app.device_app_hash` and `device.id` from the contexts. iOS and Android add them, and
  each stays the same from report to report.
- It keeps only the breadcrumbs whose category is listed.

`beforeBreadcrumb` drops a breadcrumb whose category is not listed, or that has none, as it is
recorded.

The Setup lists only `expo.updates`. The SDK builds that category from its own strings.
`sentry.event` repeats the previous event's message. The other categories can carry what a person
typed or touched.

### Quoted names

iOS writes a Cocoa message in the app's language, and the scrub goes by the quote marks, not by the
words. It knows `“…”`, `„…”`, `„…“`, `„…‟`, `«…»`, `»…«`, `”…”`, `「…」`, `״…״` and `‘…’`. Any other text in
these marks becomes `<file>` too, so an `Error` the app throws names its own parts in straight quotes
or in none.

A name can hold quote marks of its own. When they leave open where the name ends, the scrub takes all
from the first mark to the last, or to the end of the text.

### What the scrub misses

The scrub leaves straight quotes, `'…'` and `"…"`, as they are: a JavaScript error names a property
or a function in them. It cannot tell a name in no marks from the words around it. The languages below
come from Foundation's own table of messages on macOS. A name with no path reaches Sentry when:

- the app runs in Dutch or Arabic, where Cocoa puts each name in straight quotes;
- the app runs in Brazilian Portuguese, where some messages leave a name bare, such as
  `A pasta Diário não existe.`;
- the app runs in European Portuguese or Hungarian, and the file already exists, or, in Hungarian,
  the message names the folder it cannot save to;
- the app runs in Latin American Spanish or Vietnamese, and the message names a disk;
- a library writes the name in no marks, or in others than Cocoa's, such as `` `…` ``, `’…’`, `‚…‘`,
  `‹…›` or `『…』`.

Of a path, or of part of a name, this reaches Sentry:

- each folder of a path, as only the last segment goes: name a folder by an id, never by what a person
  wrote;
- a path the scrub does not know, such as a `content://` URI of Android;
- the rest of a file name in a path after a straight quote mark, or after an apostrophe with no letter
  or digit behind it, as in `/Users/me/My dogs' diary.md`;
- the middle of a name that reads as two, as `“A” secret “B.md”` does;
- the rest of a name that holds quote marks or an apostrophe, when the message is cut inside it.
  Sentry cuts one only when the app sets `maxValueLength`.

An app that names a file after what a person wrote, and meets one of these, reports the failure
without the message: `captureException({ code }, { operation })` sends the error's `code` alone, as
[createErrorReporter](reporting.md#createerrorreporter) says.

## What the scrub keeps

The scrub strips what [The scrub](#the-scrub) above lists, and keeps the rest as the app and the SDK
set it: the rest of each message and exception value, the stack, every tag, `contexts`, `user`, and
the breadcrumbs of the listed categories. So what the app puts into an event reaches Sentry:

- An `Error` the app throws keeps its message. Never write what a person typed into one; name the
  failure, and let the operation say where.
- `Sentry.setTag`, `Sentry.setContext` and `Sentry.setUser` reach every later event. Set none of
  them with a person's text, a name or an email.
- Context passed as `extra`, such as `Sentry.captureException(error, { extra })`, never arrives. A
  report that needs to say more names a narrower operation.

## What a native crash carries

The native SDK writes and sends the report of a native crash, so `beforeSend` and `beforeBreadcrumb`
never see it. The same goes for the other reports it makes: an app hang and a termination by the
system on iOS, an app that does not respond on Android. The options keep these off all of them:

- `extra`. The `NativeScope` integration stops `Sentry.setExtra` and `Sentry.setExtras` from writing
  to the native SDK.
- The breadcrumbs whose category is not listed, also when the app adds one to a scope directly.
- The breadcrumbs the native SDK records by itself, see [Native breadcrumbs](#native-breadcrumbs).
- On iOS, text from the memory near the crash.

A native crash still carries what follows. State it in the app's privacy policy:

- **The message of the crash, with no scrub.** On iOS it is the reason of an `NSException` or the
  text of a Swift `fatalError`, on Android the message of the Java or Kotlin exception and of its
  causes. It can quote a file name or a value. On iOS the `userInfo` of an `NSException` comes with
  it, in the context `user info`, and so do the warnings Swift wrote earlier in the run.
- **An id that stays the same from report to report**, so the reports of one person can be tied
  together: `app.device_app_hash` on iOS, a hash of the vendor id, the model and the bundle id;
  `device.id` on Android, the random id the SDK keeps for the install. The path of the app's folder
  on iOS and the boot time on Android can tie reports together too.
- Each tag, context and user the app set with `Sentry.setTag`, `Sentry.setContext` and
  `Sentry.setUser`, and the breadcrumbs of the listed categories.
- The device: model, system version, locale, screen size, memory, whether it is rooted; on Android
  also the time zone, battery, storage and connection type.
- The app: name, bundle id, version, build, start time; on Android also its permissions, the class of
  its activity and the store that installed it.
- The stack of each thread, the libraries in it with their paths, and the native module and method
  JavaScript was calling.

An app hang on iOS also carries the time zone, the calendar, the battery and the class names of the
view controllers on screen.

`enableNativeCrashHandling: false` after the spread sends no native crash at all.

The iOS list was read from a Release build with `@sentry/react-native` 8.28.1. The Android list and
the app hang come from the source of the native SDKs that version installs, 8.57.0 and 9.29.3.

### Native breadcrumbs

Each of these options is `false`, so its breadcrumbs reach neither a native crash nor a JavaScript
error, even when their category is listed:

| option                               | platform | what it records                                                        |
| ------------------------------------ | -------- | ---------------------------------------------------------------------- |
| `enableAutoBreadcrumbTracking`       | iOS      | the title of each screen and of a tapped button, app and device events |
| `enableNetworkBreadcrumbs`           | iOS      | the URL of each request                                                |
| `enableActivityLifecycleBreadcrumbs` | Android  | each state of an activity                                              |
| `enableAppLifecycleBreadcrumbs`      | Android  | the app going to the foreground or the background                      |
| `enableSystemEventBreadcrumbs`       | Android  | system events, such as a low battery                                   |
| `enableAppComponentBreadcrumbs`      | Android  | low memory and a turned screen                                         |
| `enableNetworkEventBreadcrumbs`      | Android  | a change of the connection                                             |

An app that needs one sets it to `true` after the spread, and lists its category to see it on a
JavaScript error. A native crash then carries all that option records, listed or not.

Some native breadcrumbs are out of reach of these options:

- On Android a tap, a scroll or a swipe on a native view with a resource name leaves a breadcrumb
  with the class and that name. The `meta-data` entry `io.sentry.breadcrumbs.user-interaction` set to
  `false` in the Android manifest turns that off.
- `@sentry/react-native` below 8.28.0 reads none of the options above, and below 8.22.0 an iOS crash
  carries text from memory too.
- In an app with a `sentry.options.json`, the native SDK starts from that file, before JavaScript, so
  the file has to hold these options.
