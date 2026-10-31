---
"@byarcadia-app/payments": minor
---

`@byarcadia-app/payments/testing` stands in for `react-native-purchases` in a Consumer App's tests:
a fake SDK that imports no test runner, and fixtures for customer info, offerings, purchases and
errors. A paywall screen renders over it without the native module and without `vi.mock`; the
README's Testing section shows the Vitest config.
