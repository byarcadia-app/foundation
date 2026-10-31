import type { PostHogOptions } from "posthog-react-native";
import { z } from "zod";

import type { EventRegistry, PropRegistry, PropSpec } from "./registry.ts";

type BeforeSend = Exclude<NonNullable<PostHogOptions["before_send"]>, readonly object[]>;
type CaptureEvent = Parameters<BeforeSend>[0];
type Properties = NonNullable<CaptureEvent["properties"]>;
type Allows = (key: string, value: Properties[string]) => boolean;

/** The SDK's lifecycle events and the props each keeps: `Application Opened`'s `url` is the deep link. */
const LIFECYCLE_EVENTS = new Map<string, readonly string[]>([
  ["Application Installed", []],
  ["Application Updated", ["previous_version", "previous_build"]],
  ["Application Opened", []],
  ["Application Became Active", []],
  ["Application Backgrounded", []],
]);

/** What the SDK stamps on every event; a prop a later SDK adds is cut until it is named here. */
const SDK_PROPERTIES = new Set([
  "$lib",
  "$lib_version",
  "$session_id",
  "$process_person_profile",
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

function schemaOf(spec: PropSpec): z.ZodType {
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
  return (key, value) => schemas.get(key)?.safeParse(value).success ?? false;
}

function keep(from: Properties | undefined, allows: Allows): Properties {
  const kept: Properties = {};
  for (const [key, value] of Object.entries(from ?? {})) {
    if (allows(key, value)) {
      kept[key] = value;
    }
  }
  return kept;
}

/**
 * The allowlist `before_send` runs: an event outside the registry and the SDK's lifecycle is
 * dropped, and every prop it carries is cut to what was declared for it and the SDK's own.
 */
export function createBeforeSend(
  events: EventRegistry,
  personProperties: PropRegistry,
): BeforeSend {
  const eventAllows = new Map(
    Object.entries(events).map(([name, props]) => [name, allowsOf(props)]),
  );
  const personAllows = allowsOf(personProperties);

  const allowsFor = (event: string): Allows | null => {
    const lifecycle = LIFECYCLE_EVENTS.get(event);
    if (lifecycle) {
      return (key) => lifecycle.includes(key);
    }
    return eventAllows.get(event) ?? null;
  };

  return (captured) => {
    const declared = allowsFor(captured.event);
    if (!declared) {
      return null;
    }

    const properties = keep(
      captured.properties,
      (key, value) => SDK_PROPERTIES.has(key) || personAllows(key, value) || declared(key, value),
    );

    return { ...captured, properties, $set: undefined, $set_once: undefined };
  };
}
