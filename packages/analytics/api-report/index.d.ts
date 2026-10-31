import PostHog, { PostHogOptions } from "posthog-react-native";
//#region src/registry.d.ts
/** What one prop may hold. There is no `string` kind, so free text has no type to arrive in. */
type PropSpec = {
  readonly kind: "oneOf";
  readonly values: readonly [string, ...string[]];
} | {
  readonly kind: "boolean";
} | {
  readonly kind: "integer";
};
/** The props one event or the person carries, by name. */
type PropRegistry = Readonly<Record<string, PropSpec>>;
/** Every event the app sends, by name, and the props each carries. */
type EventRegistry = Readonly<Record<string, PropRegistry>>;
type ValueOf<Spec extends PropSpec> = Spec extends {
  kind: "oneOf";
  values: readonly (infer Value extends string)[];
} ? Value : Spec extends {
  kind: "boolean";
} ? boolean : number;
/** The values a registry's props take: a listed literal, a boolean or an integer. */
type PropValues<Props extends PropRegistry> = { readonly [Name in keyof Props]: ValueOf<Props[Name]>; };
//#endregion
//#region src/create-analytics.d.ts
/** The calls the Package makes on the app's PostHog client. */
type AnalyticsClient = Pick<PostHog, "capture" | "flush" | "optIn" | "optOut" | "register" | "reset" | "screen" | "setPersonProperties">;
type AnalyticsConfig<Events extends EventRegistry, Person extends PropRegistry> = {
  /** Every event the app sends and the props each carries; nothing else leaves the device. */
  events: Events;
  /** Stamped on every later event and set on the install's person profile. */
  personProperties: Person;
  /** Stamped on every event, the SDK's lifecycle events included. */
  environment: string;
  /** Reads the analytics switch from the app's storage. */
  isEnabled: () => boolean;
  /** Writes the analytics switch to the app's storage. */
  setEnabled: (isEnabled: boolean) => void;
  /** Builds the app's client from these options, or returns `null` without a key. */
  createClient: (options: PostHogOptions) => AnalyticsClient | null;
};
type PropsArgument<Props extends PropRegistry> = keyof Props extends never ? [] : [props: PropValues<Props>];
type Analytics<Events extends EventRegistry, Person extends PropRegistry> = {
  startAnalytics: () => void;
  track: <Name extends keyof Events & string>(event: Name, ...props: PropsArgument<Events[Name]>) => void;
  describePerson: (properties: Partial<PropValues<Person>>) => void;
  useScreenTracking: (segments: readonly string[]) => void;
  turnAnalyticsOff: () => Promise<void>;
  turnAnalyticsOn: () => Promise<void>;
  resetAnalytics: () => Promise<void>;
};
export declare function createAnalytics<const Events extends EventRegistry, const Person extends PropRegistry>(config: AnalyticsConfig<Events, Person>): Analytics<Events, Person>;
//#endregion
export type { Analytics, AnalyticsClient, AnalyticsConfig, EventRegistry, PropRegistry, PropSpec, PropValues };