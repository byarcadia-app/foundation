import { afterEach, expect, it, vi } from "vitest";

const RIGHT = {
  EXPO_PUBLIC_ENVIRONMENT: "production",
  EXPO_PUBLIC_SENTRY_DSN: "https://madeup@o1.ingest.de.sentry.io/42",
  EXPO_PUBLIC_APP_STORE_ID: "1234567890",
};

const envOf = async (values: Record<string, string>) => {
  vi.resetModules();
  for (const [key, value] of Object.entries(values)) {
    vi.stubEnv(key, value);
  }

  return (await import("./env")).env;
};

afterEach(() => {
  vi.unstubAllEnvs();
});

it("keeps right values", async () => {
  expect(await envOf(RIGHT)).toEqual({
    environment: "production",
    sentryDsn: "https://madeup@o1.ingest.de.sentry.io/42",
    appStoreId: "1234567890",
  });
});

it("reads a malformed or empty value as unset and keeps the other key", async () => {
  expect(await envOf({ ...RIGHT, EXPO_PUBLIC_SENTRY_DSN: "" })).toEqual({
    environment: "production",
    sentryDsn: undefined,
    appStoreId: "1234567890",
  });
  expect(await envOf({ ...RIGHT, EXPO_PUBLIC_ENVIRONMENT: "staging" })).toEqual({
    environment: undefined,
    sentryDsn: "https://madeup@o1.ingest.de.sentry.io/42",
    appStoreId: "1234567890",
  });
  expect(await envOf({ ...RIGHT, EXPO_PUBLIC_APP_STORE_ID: "id1234567890" })).toEqual({
    environment: "production",
    sentryDsn: "https://madeup@o1.ingest.de.sentry.io/42",
    appStoreId: undefined,
  });
});
