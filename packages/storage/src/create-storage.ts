import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { MMKV } from "react-native-mmkv";
import * as z from "zod/v4/core";

/** The calls the Package makes on the app's MMKV instance. */
export type StorageInstance = Pick<
  MMKV,
  "addOnValueChangedListener" | "getString" | "remove" | "set"
>;

/** One stored value: the MMKV key it lives under, the schema it is parsed with, and its default. */
export type StorageEntry<Schema extends z.$ZodType> = {
  key: string;
  schema: Schema;
  default: NoInfer<z.output<Schema>>;
};

/** The schema of each entry, by the name the app reads and writes it under. */
type Schemas = Record<string, z.$ZodType>;

/** What a write takes: the schema's input, which JSON can hold, so `undefined` is left out. */
type Written<Schema extends z.$ZodType> = Exclude<z.input<Schema>, undefined>;

export type Storage<S extends Schemas> = {
  getStored: <Name extends keyof S>(name: Name) => z.output<S[Name]>;
  setStored: <Name extends keyof S>(name: Name, value: Written<S[Name]>) => void;
  removeStored: (name: keyof S) => void;
  useStored: <Name extends keyof S>(
    name: Name,
  ) => [value: z.output<S[Name]>, setValue: (value: Written<S[Name]>) => void];
};

function parseStored<Schema extends z.$ZodType>(
  stored: string | undefined,
  entry: StorageEntry<Schema>,
): z.output<Schema> {
  if (stored === undefined) {
    return entry.default;
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(stored);
  } catch {
    return entry.default;
  }

  const parsed = z.safeParse(entry.schema, decoded);
  return parsed.success ? parsed.data : entry.default;
}

/** Reads and writes the app's own MMKV instance through its registry; it never creates one. */
export function createStorage<S extends Schemas>(
  instance: StorageInstance,
  entries: { [Name in keyof S]: StorageEntry<S[Name]> },
): Storage<S> {
  const getStored: Storage<S>["getStored"] = (name) =>
    parseStored(instance.getString(entries[name].key), entries[name]);

  const setStored: Storage<S>["setStored"] = (name, value) => {
    instance.set(entries[name].key, JSON.stringify(value));
  };

  const useStored: Storage<S>["useStored"] = (name) => {
    const entry = entries[name];
    const { key } = entry;

    const subscribe = useCallback(
      (onStoreChange: () => void) => {
        const listener = instance.addOnValueChangedListener((changedKey) => {
          if (changedKey === key) {
            onStoreChange();
          }
        });
        return () => {
          listener.remove();
        };
      },
      [key],
    );
    // The snapshot is the stored string, which compares by value; a parsed object would differ on
    // every read and render without end.
    const stored = useSyncExternalStore(
      subscribe,
      useCallback(() => instance.getString(key), [key]),
    );
    const value = useMemo(() => parseStored(stored, entry), [stored, entry]);
    const setValue = useCallback(
      (next: Written<S[typeof name]>) => {
        setStored(name, next);
      },
      [name],
    );

    return [value, setValue];
  };

  return {
    getStored,
    setStored,
    removeStored: (name) => {
      instance.remove(entries[name].key);
    },
    useStored,
  };
}
