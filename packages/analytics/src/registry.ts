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

/**
 * Throws when a prop name takes two kinds across the events and the person properties: PostHog
 * types a property once per project, and breaks the other kind's values down as none.
 */
export function assertOneKindPerProp(events: EventRegistry, personProperties: PropRegistry): void {
  const owners: [owner: string, props: PropRegistry][] = [
    ...Object.entries(events),
    ["the person properties", personProperties],
  ];
  const seen = new Map<string, { kind: PropSpec["kind"]; owner: string }>();

  for (const [owner, props] of owners) {
    for (const [name, { kind }] of Object.entries(props)) {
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
