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
