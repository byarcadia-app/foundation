# Sentry's options and the scrub

Part of the `byarcadia-app-error-reporting` skill. Read it to build the options of `Sentry.init`, or to tell what an event carries to Sentry.

## createSentryOptions

| parameter                  | type                  |                                                   |
| -------------------------- | --------------------- | ------------------------------------------------- |
| `dsn`                      | `string \| undefined` | Sentry stays off without one                      |
| `environment`              | `string`              | the environment each event carries                |
| `keptBreadcrumbCategories` | `readonly string[]`   | the categories a breadcrumb needs to reach Sentry |

It returns `ReactNativeOptions` with:

| option                      | value                           | why                                                          |
| --------------------------- | ------------------------------- | ------------------------------------------------------------ |
| `enabled`                   | `!__DEV__ && dsn !== undefined` | development logs instead of reporting                        |
| `sampleRate`                | `1`                             | every error is sent                                          |
| `sendDefaultPii`            | unset, which is off             | integrations attach no personal data                         |
| `attachScreenshot`          | `false`                         | the screen shows what a person wrote                         |
| `attachViewHierarchy`       | `false`                         | the views on screen and their identifiers stay on the device |
| `enableAutoSessionTracking` | `true`                          | release health counts crash-free sessions                    |
| `beforeSend`                | the scrub                       | see below                                                    |
| `beforeBreadcrumb`          | the breadcrumb filter           | see below                                                    |

Every other option is the app's: spread the result into `Sentry.init` and add it. An app that sets
its own `beforeSend` or `beforeBreadcrumb` replaces the scrub.

### The scrub

`beforeSend` changes each event before it leaves the device:

- It strips the `params:` tail Drizzle appends to a failed query, from the message and from each
  exception value. The params are what a person wrote.
- It replaces the last segment of a `file://` or app-container path with `<file>`, in the message and
  in each exception value, causes included. A native file error quotes the path, and a file name can
  carry what a person wrote.
- It replaces a name in curly or angled quote marks with `<file>`, in the same places. A Cocoa file
  error quotes the file and its folder with no path: `You don’t have permission to save the file
  “<file>” in the folder “<file>”.` See [Quoted names](#quoted-names).
- It drops `extra`.
- It keeps only the breadcrumbs whose category is listed.

`beforeBreadcrumb` drops a breadcrumb whose category is not listed, or that has none, as it is
recorded.

The Setup lists only `expo.updates`. The SDK builds that category from its own strings.
`sentry.event` repeats the previous event's message. The other categories can carry what a person
typed or touched.

### Quoted names

iOS writes a Cocoa message in the app's language, and the scrub goes by the quote marks, not by the
words. It knows `“…”`, `„…”`, `„…“`, `«…»`, `»…«`, `”…”`, `「…」`, `״…״` and `‘…’`. Any other text in
these marks becomes `<file>` too, so an `Error` the app throws names its own parts in straight quotes
or in none.

A name can hold quote marks of its own. When they leave open where the name ends, the scrub takes all
from the first mark to the last, or to the end of the text.

### What the scrub misses

The scrub leaves straight quotes, `'…'` and `"…"`, as they are: a JavaScript error names a property
or a function in them. It cannot tell a name that stands in no marks from the words around it. So a
name with no path reaches Sentry when:

- the app runs in Dutch or Arabic, where Cocoa puts each name in straight quotes;
- the app runs in Brazilian Portuguese, where some messages leave the name of a file or a folder
  bare, such as `A pasta Diário não existe.`;
- the app runs in European Portuguese or Hungarian, and the file already exists, or, in Hungarian,
  the message names the folder it cannot save to;
- the app runs in Latin American Spanish or Vietnamese, and the message names a disk;
- a library writes the name in straight quotes or in none.

Part of a name reaches Sentry when:

- a file name in a path holds a straight quote mark, or an apostrophe with no letter or digit after
  it, as in `/Users/me/My dogs' diary.md`: the scrub ends at that mark;
- a name holds a closing mark and then an opening one, so that it reads as two names, as
  `“A” secret “B.md”` does;
- the message is cut inside a name that holds quote marks or an apostrophe. Sentry cuts one only when the app sets
  `maxValueLength`.

The languages come from Foundation's own table of messages on macOS. An app that names a file after
what a person wrote, and meets one of these, reports the failure without the message:
`captureException({ code }, { operation })` sends the error's `code` alone, as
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
