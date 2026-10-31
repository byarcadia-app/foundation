# @byarcadia-app/anti-slop

## 0.1.0

### Minor Changes

- e4e8c83: First release. The `anti-slop` oxlint JS plugin, for a Consumer App to install as a dev dependency
  in place of a vendored copy: 16 rules vendored from dmmulroy/anti-slop and 19 of Foundation's own,
  each off until the app's config turns it on as `anti-slop/<rule>`. It runs on oxlint 1.88.0 exactly,
  an optional peer that an app on Vite+ leaves out.
