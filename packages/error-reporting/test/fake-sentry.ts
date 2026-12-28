import type * as Sentry from "@sentry/react-native";
import { vi } from "vite-plus/test";

/** The slice of `@sentry/react-native` the reporter calls. */
export const captureException = vi.fn<typeof Sentry.captureException>();

/** The slice of a scope the options touch: the user of the reports. */
export class Scope {
  private user: Sentry.User | undefined;

  getUser(): Sentry.User | undefined {
    return this.user;
  }

  setUser(user: Sentry.User | null): this {
    this.user = user ?? undefined;
    return this;
  }
}

/** The scope the SDK keeps for the app; a test clears its user before it starts. */
export const isolationScope = new Scope();

export const getIsolationScope = () => isolationScope;

/** The call the SDK hands on to its native half. */
export const setUser = vi.fn<typeof Sentry.setUser>();

/** The client of the started SDK, down to the hooks an integration registers on it. */
export const hooks = new Map<string, () => void>();

export const getClient = () => ({ on: (hook: string, run: () => void) => hooks.set(hook, run) });
