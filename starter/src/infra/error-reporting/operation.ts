import type { UiOperation } from "@byarcadia-app/ui";

/** Every place the app reports from. A tag, never a message: a fixed list carries no user text. */
export type Operation =
  // The names `database`'s gate gives its own operations.
  | "open"
  | "migrate"
  | "seed"
  | "render"
  // What `ui` reports: haptics, accessibility reads and links.
  | UiOperation;
