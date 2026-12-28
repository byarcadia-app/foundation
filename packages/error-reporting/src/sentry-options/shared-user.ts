import * as Sentry from "@sentry/react-native";

/**
 * One user for every install. To an event with no user the native SDKs add an id they keep for the
 * install, which ties together all the reports of one person.
 */
const SHARED_USER = { id: "app" };

/**
 * Sets the shared user inside `Sentry.init`, so a later `setUser` of the app wins, then for native.
 * An integration stays in JavaScript: below @sentry/react-native 8.30.0 a function in
 * `initialScope` reaches iOS, which crashes on it.
 */
export const sharedUserIntegration = {
  name: "SharedUser",
  setup(): void {
    Sentry.getIsolationScope().setUser(SHARED_USER);
    // `Sentry.init` makes its client the current one before it sets the integrations up.
    Sentry.getClient<Sentry.ReactNativeClient>()?.on("afterInit", () => {
      Sentry.setUser(Sentry.getIsolationScope().getUser() ?? SHARED_USER);
    });
  },
};
