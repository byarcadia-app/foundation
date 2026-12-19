# Testing

Part of the `byarcadia-app-error-reporting` skill. Read it to test code of the app that reports errors.

## Testing

The Package ships no `./testing` entry. Its own tests replace `@sentry/react-native` with a fake and
set `__DEV__` to `false`, and an app's tests do the same to see the call: with `__DEV__` true the
reporter only logs. The boundary's tests render it with React Testing Library under happy-dom.
