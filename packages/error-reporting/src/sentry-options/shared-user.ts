import * as Sentry from "@sentry/react-native";

/**
 * One user for every install. To an event with no user the native SDKs add an id they keep for the
 * install, which ties together all the reports of one person.
 */
const SHARED_USER = { id: "app" };

/** Runs inside `Sentry.init` as its `initialScope`, so a later `Sentry.setUser` of the app wins. */
export function setSharedUser(scope: Sentry.Scope): Sentry.Scope {
  Sentry.getIsolationScope().setUser(SHARED_USER);
  return scope;
}

/** The native SDK starts after `Sentry.init` returns, and takes the user only from then on. */
export function sendUserToNative(): void {
  Sentry.setUser(Sentry.getIsolationScope().getUser() ?? SHARED_USER);
}
