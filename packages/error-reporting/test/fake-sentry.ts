import type * as Sentry from "@sentry/react-native";
import { vi } from "vite-plus/test";

/** The slice of `@sentry/react-native` the reporter calls. */
export const captureException = vi.fn<typeof Sentry.captureException>();

type Extras = Parameters<Sentry.Scope["setExtras"]>[0];

/** The slice of a scope the options touch: the user, the extra data and the breadcrumbs. */
export class Scope {
  breadcrumbs: Sentry.Breadcrumb[] = [];
  extra: Extras = {};
  private user: Sentry.User | undefined;

  getUser(): Sentry.User | undefined {
    return this.user;
  }

  setUser(user: Sentry.User | null): this {
    this.user = user ?? undefined;
    return this;
  }

  setExtra(key: string, value: Extras[string]): this {
    this.extra = { ...this.extra, [key]: value };
    return this;
  }

  setExtras(extras: Extras): this {
    this.extra = { ...this.extra, ...extras };
    return this;
  }

  addBreadcrumb(breadcrumb: Sentry.Breadcrumb, _maxBreadcrumbs?: number): this {
    this.breadcrumbs = [...this.breadcrumbs, breadcrumb];
    return this;
  }

  clear(): this {
    this.breadcrumbs = [];
    this.extra = {};
    this.user = undefined;
    return this;
  }
}

/** The one scope of the native SDK. A native crash report carries it as it is. */
export const nativeScope = new Scope();

const globalScope = new Scope();

/** The scope the SDK keeps for the app. */
export const isolationScope = new Scope();

/** Empties each scope and makes both of JavaScript write to the native one, as `Sentry.init` does. */
export function resetScopes(): void {
  nativeScope.clear();
  for (const scope of [globalScope, isolationScope]) {
    scope.clear();
    scope.setExtra = (key, value) => {
      nativeScope.setExtra(key, value);
      return Scope.prototype.setExtra.call(scope, key, value);
    };
    scope.setExtras = (extras) => {
      nativeScope.setExtras(extras);
      return Scope.prototype.setExtras.call(scope, extras);
    };
    scope.addBreadcrumb = (breadcrumb, maxBreadcrumbs) => {
      nativeScope.addBreadcrumb(breadcrumb);
      return Scope.prototype.addBreadcrumb.call(scope, breadcrumb, maxBreadcrumbs);
    };
  }
}

export const getGlobalScope = () => globalScope;

export const getIsolationScope = () => isolationScope;

/** The call the SDK hands on to its native half. */
export const setUser = vi.fn<typeof Sentry.setUser>();

/** The client of the started SDK, down to the hooks an integration registers on it. */
export const hooks = new Map<string, () => void>();

export const getClient = () => ({ on: (hook: string, run: () => void) => hooks.set(hook, run) });
