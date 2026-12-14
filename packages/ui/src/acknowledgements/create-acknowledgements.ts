import { useSyncExternalStore } from "react";

import { reportThrow } from "#src/rethrow-later.ts";
import type { UiErrorHandler } from "#src/ui-modules.ts";

import { acknowledgementsSchema } from "./schema.ts";
import type { Acknowledgements } from "./schema.ts";

/** What `onError` receives as `operation` when the list fails to load or to parse. */
const LOAD_OPERATION = "acknowledgements.load";

/** A work the app is built on, shown on top of `FeaturedAcknowledgementsScreen`. */
export type FeaturedWork = {
  /** The work's `name` in the list, such as `heroui-native`. */
  name: string;
  /** The name a person knows it by, such as "HeroUI Native", on every screen; `name` when absent. */
  label?: string;
};

export type AcknowledgementsConfig = {
  /**
   * Returns the app's `licences.json` unparsed, called once, as the first screen opens: a dynamic
   * `import()` keeps a long list out of the app's start.
   */
  load: () => Promise<object>;
  /** The few works the app is built on, in the order `FeaturedAcknowledgementsScreen` shows them. */
  featured?: readonly FeaturedWork[];
  /**
   * Told once of a load that rejects or a list the schema refuses, with the operation
   * `acknowledgements.load`; without it the error is rethrown on a later task.
   */
  onError?: UiErrorHandler;
};

/** Where the list stands: a failed one stays failed, since a list in the bundle fails the same way again. */
export type AcknowledgementsState =
  | { status: "loading" }
  | { status: "loaded"; acknowledgements: Acknowledgements }
  | { status: "failed" };

/** The app's list, which the Acknowledgements screens take; it loads on the first screen that reads it. */
export type AcknowledgementsSource = {
  featured: readonly FeaturedWork[];
  /** Where the list stands now. */
  read: () => AcknowledgementsState;
  /** Listens for the list to settle, and starts its load on the first call. */
  subscribe: (listener: () => void) => () => void;
};

/** The app's acknowledgements list, loaded once and parsed with `acknowledgementsSchema`. */
export function createAcknowledgements({
  load,
  featured = [],
  onError,
}: AcknowledgementsConfig): AcknowledgementsSource {
  let state: AcknowledgementsState = { status: "loading" };
  let hasStarted = false;
  const listeners = new Set<() => void>();

  const settle = (next: AcknowledgementsState) => {
    state = next;
    for (const listener of listeners) {
      listener();
    }
  };

  const start = async () => {
    try {
      const acknowledgements = acknowledgementsSchema.parse(await load());
      settle({ status: "loaded", acknowledgements });
    } catch (cause) {
      settle({ status: "failed" });
      reportThrow(onError, cause, LOAD_OPERATION);
    }
  };

  return {
    featured,
    read: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      if (!hasStarted) {
        hasStarted = true;
        void start();
      }
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Where the list stands, which re-renders the screen once it settles. */
export function useAcknowledgementsState(source: AcknowledgementsSource): AcknowledgementsState {
  return useSyncExternalStore(source.subscribe, source.read);
}

/** The list a screen shows, or `undefined` while it loads and after it failed. */
export function useAcknowledgements(source: AcknowledgementsSource): Acknowledgements | undefined {
  const state = useAcknowledgementsState(source);
  return state.status === "loaded" ? state.acknowledgements : undefined;
}
