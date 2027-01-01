import type { PostHogOptions } from "posthog-react-native";
import * as z from "zod/mini";

import { ENVIRONMENT_PROP } from "#src/registry/registry.ts";
import type { EventRegistry, PropRegistry, PropSpec, PropValue } from "#src/registry/registry.ts";

/** One link of the SDK's `before_send` chain. */
export type BeforeSend = Exclude<NonNullable<PostHogOptions["before_send"]>, readonly object[]>;
/** An event as `before_send` receives it. */
export type CaptureEvent = Parameters<BeforeSend>[0];
type Properties = NonNullable<CaptureEvent["properties"]>;
type Allows = (key: string, value: Properties[string]) => boolean;

/** Sent and flushed as the switch turns off: the one event the Package sends of its own. */
export const OPTED_OUT_EVENT = "analytics_opted_out";

/**
 * The SDK's lifecycle events and the props each keeps. `from_background` tells a return from a launch;
 * the `url` of `Application Opened`, the deep link, is cut.
 */
const LIFECYCLE_EVENTS = new Map<string, readonly string[]>([
  ["Application Installed", []],
  ["Application Updated", ["previous_version", "previous_build"]],
  ["Application Opened", ["from_background"]],
  ["Application Backgrounded", []],
]);

/** What the SDK stamps on every event; a prop a later SDK adds is cut until it is named here. */
const SDK_PROPERTIES = new Set([
  "$lib",
  "$lib_version",
  "$is_identified",
  "$app_build",
  "$app_name",
  "$app_namespace",
  "$app_version",
  "$device_type",
  "$device_manufacturer",
  "$device_name",
  "$os_name",
  "$os_version",
  "$is_emulator",
  "$locale",
  "$timezone",
  "$screen_height",
  "$screen_width",
]);

/** Of a call's options, the one the SDK sets itself; `product_tour_id`, for one, holds any text. */
const optionsSchema = z.object({ process_person_profile: z.optional(z.boolean()) });

/** Route segments as `useSegments()` gives them: templates such as `[id]`, never a value. */
const screenNameSchema = z.string().check(z.regex(/^[a-z0-9_+()[\]-]+(?:\/[a-z0-9_+()[\]-]+)*$/));

/** The SDK's own is a UUID; a registered or tracked `$session_id` replaces it and may hold any text. */
const sessionIdSchema = z.uuid();

/** The SDK's mark that tells PostHog to look up no place for the event's IP. */
const GEOIP_MARK = "$geoip_disable";

/** A screen's name, its segments joined; `null` for the root or a segment that is not a template. */
export function screenNameOf(segments: readonly string[]): string | null {
  return z.safeParse(screenNameSchema, segments.join("/")).data ?? null;
}

function schemaOf(spec: PropSpec): z.ZodMiniType {
  switch (spec.kind) {
    case "oneOf":
      return z.enum(spec.values);
    case "boolean":
      return z.boolean();
    case "integer":
      return z.int();
  }
}

function allowsOf(registry: PropRegistry): Allows {
  const schemas = new Map(Object.entries(registry).map(([key, spec]) => [key, schemaOf(spec)]));
  return (key, value) => {
    const schema = schemas.get(key);
    return schema !== undefined && z.safeParse(schema, value).success;
  };
}

/** Cuts a value to the props `registry` declares, each with a value its spec accepts. */
export function createPropFilter(
  registry: PropRegistry,
): (props: Readonly<Record<string, PropValue | undefined>>) => Record<string, PropValue> {
  const allows = allowsOf(registry);
  return (props) => keep(props, allows);
}

function keep<Value extends Properties[string]>(
  from: Readonly<Record<string, Value | undefined>> | undefined,
  allows: Allows,
): Record<string, Value> {
  const kept: Record<string, Value> = {};
  for (const [key, value] of Object.entries(from ?? {})) {
    if (value !== undefined && allows(key, value)) {
      kept[key] = value;
    }
  }
  return kept;
}

export type Allowlist = {
  events: EventRegistry;
  personProperties: PropRegistry;
  environment: string;
};

/**
 * Drops an event outside the registry and the SDK's lifecycle, cuts each prop to what was declared
 * and the SDK's own, and stamps the environment: `register()` would wait for the SDK's init.
 */
export function createBeforeSend({ events, personProperties, environment }: Allowlist): BeforeSend {
  const eventAllows = new Map(
    Object.entries({ [OPTED_OUT_EVENT]: {}, ...events }).map(([name, props]) => [
      name,
      allowsOf(props),
    ]),
  );
  const personAllows = allowsOf(personProperties);

  const allowsFor = (event: string): Allows | null => {
    const lifecycle = LIFECYCLE_EVENTS.get(event);
    if (lifecycle) {
      return (key, value) =>
        lifecycle.includes(key) &&
        (key !== "from_background" || z.safeParse(z.boolean(), value).success);
    }
    if (event === "$screen" || event === "$set") {
      return () => false;
    }
    return eventAllows.get(event) ?? null;
  };

  return (captured) => {
    const declared = allowsFor(captured.event);
    if (!declared) {
      return null;
    }

    const properties = keep(captured.properties, (key, value) => {
      if (key === "$screen_name") {
        return z.safeParse(screenNameSchema, value).success;
      }
      if (key === "$session_id") {
        return z.safeParse(sessionIdSchema, value).success;
      }
      if (key === GEOIP_MARK) {
        return z.safeParse(z.boolean(), value).success;
      }
      return SDK_PROPERTIES.has(key) || personAllows(key, value) || declared(key, value);
    });

    const { $set: _set, $set_once: _setOnce, options, ...rest } = captured;
    const person = captured.event === "$set" ? keep(captured.$set, personAllows) : undefined;

    return {
      ...rest,
      properties: { ...properties, [ENVIRONMENT_PROP]: environment },
      ...(person === undefined ? {} : { $set: person }),
      // Left out, the SDK would send the call's own options.
      ...(options === undefined ? {} : { options: z.safeParse(optionsSchema, options).data ?? {} }),
    };
  };
}
