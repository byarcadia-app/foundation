/** What one prop may hold. There is no `string` kind, so free text has no type to arrive in. */
export type PropSpec =
  | { readonly kind: "oneOf"; readonly values: readonly [string, ...string[]] }
  | { readonly kind: "boolean" }
  | { readonly kind: "integer" };

/** The props one event or the person carries, by name. */
export type PropRegistry = Readonly<Record<string, PropSpec>>;

/** Every event the app sends, by name, and the props each carries. */
export type EventRegistry = Readonly<Record<string, PropRegistry>>;

/** What any prop holds, whatever its spec. */
export type PropValue = string | boolean | number;

type ValueOf<Spec extends PropSpec> = Spec extends {
  kind: "oneOf";
  values: readonly (infer Value extends string)[];
}
  ? Value
  : Spec extends { kind: "boolean" }
    ? boolean
    : number;

/** The values a registry's props take: a listed literal, a boolean or an integer. */
export type PropValues<Props extends PropRegistry> = {
  readonly [Name in keyof Props]: ValueOf<Props[Name]>;
};

/** The prop the allowlist stamps on every event, with the app's environment. */
export const ENVIRONMENT_PROP = "environment";

/**
 * Throws when a prop name takes two kinds across the events and the person properties, since
 * PostHog types a property once per project, or when a prop is named as the stamped environment or
 * with PostHog's `$`: the SDK sends a registered `$app_version` in place of its own.
 */
export function assertRegistry(events: EventRegistry, personProperties: PropRegistry): void {
  const owners: [owner: string, props: PropRegistry][] = [
    ...Object.entries(events),
    ["the person properties", personProperties],
  ];
  const seen = new Map<string, { kind: PropSpec["kind"]; owner: string }>();

  for (const [owner, props] of owners) {
    for (const [name, { kind }] of Object.entries(props)) {
      if (name === ENVIRONMENT_PROP) {
        throw new Error(
          `"${ENVIRONMENT_PROP}" is stamped on every event; the registry may not declare it, as ${owner} does.`,
        );
      }
      if (name.startsWith("$")) {
        throw new Error(
          `A prop name may not start with "$", which PostHog keeps for its own: "${name}" in ${owner}.`,
        );
      }
      const first = seen.get(name);
      if (first && first.kind !== kind) {
        throw new Error(
          `A prop keeps one kind across the registry: "${name}" is ${first.kind} in ${first.owner} and ${kind} in ${owner}.`,
        );
      }
      seen.set(name, first ?? { kind, owner });
    }
  }
}
