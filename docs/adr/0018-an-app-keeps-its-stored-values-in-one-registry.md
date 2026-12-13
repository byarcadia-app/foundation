---
status: accepted
---

# A Consumer App keeps its stored values in one registry on one MMKV instance

A Consumer App creates one MMKV instance with an id of its own and passes it, with a single registry, to `@byarcadia-app/storage`. Every stored value is an entry of that registry: a fixed key string, a zod schema and a default. A value is parsed on every read, and an unknown name fails the typecheck.

Each key string opens with the app's prefix, such as `@<app>/`. A key is part of what people have stored, so it never changes after a release.

## Considered options

- **Call `react-native-mmkv` directly per feature.** Keys and defaults spread over the code and drift apart.
- **Let the Package create the instance.** The app owns every vendor SDK (ADR 0007): the Package takes the instance and never creates one, so no read reaches MMKV's default instance by mistake.

## Consequences

- `storage`: a new value is a registry entry, never a new MMKV call, and a key composed at run time stays out of the registry.
- The app's doc of its storage lists its instance id, its prefix and its entries.
