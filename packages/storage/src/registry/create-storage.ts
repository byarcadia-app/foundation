import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { MMKV } from "react-native-mmkv";
import * as z from "zod/v4/core";

import {
  createDeletion as createDeletionOver,
  type Deletion,
  type DeletionOptions,
} from "#src/deletion/create-deletion.ts";

/** The calls the Package makes on the app's MMKV instance. */
export type StorageInstance = Pick<
  MMKV,
  "addOnValueChangedListener" | "byteSize" | "getAllKeys" | "getString" | "remove" | "set" | "trim"
>;

/** One stored value: the MMKV key it lives under, the schema it is parsed with, and its default. */
export type StorageEntry<Schema extends z.$ZodType> = {
  key: string;
  schema: Schema;
  default: NoInfer<z.output<Schema>>;
};

/** The schema of each entry, by the name the app reads and writes it under. */
type SchemaMap = Record<string, z.$ZodType>;

/** What a write takes: the schema's output, which it encodes to JSON, so `undefined` is left out. */
type Written<Schema extends z.$ZodType> = Exclude<z.output<Schema>, undefined>;

export type Storage<Schemas extends SchemaMap> = {
  getStored: <Name extends keyof Schemas>(name: Name) => z.output<Schemas[Name]>;
  setStored: <Name extends keyof Schemas>(name: Name, value: Written<Schemas[Name]>) => void;
  removeStored: (name: keyof Schemas) => void;
  useStored: <Name extends keyof Schemas>(
    name: Name,
  ) => [value: z.output<Schemas[Name]>, setValue: (value: Written<Schemas[Name]>) => void];
  /** The app's one deletion of all data, which the next launch finishes after a quit. */
  createDeletion: (options: DeletionOptions<keyof Schemas>) => Deletion;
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

  // SAFETY: `safeDecode` types its input as the schema's input, and checks that input at run time;
  // the JSON the app stored is the very thing it checks, and a mismatch is a failed result.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const parsed = z.safeDecode(entry.schema, decoded as z.input<Schema>);
  return parsed.success ? parsed.data : entry.default;
}

/** Reads and writes the app's own MMKV instance through its registry; it never creates one. */
export function createStorage<Schemas extends SchemaMap>(
  instance: StorageInstance,
  entries: { [Name in keyof Schemas]: StorageEntry<Schemas[Name]> },
): Storage<Schemas> {
  const getStored: Storage<Schemas>["getStored"] = (name) => {
    const entry = entries[name];
    return parseStored(instance.getString(entry.key), entry);
  };

  const setStored: Storage<Schemas>["setStored"] = (name, value) => {
    const entry = entries[name];
    const encoded = z.safeEncode(entry.schema, value);
    if (!encoded.success) {
      throw new Error(`Cannot store "${String(name)}": the value does not fit its schema.`, {
        cause: encoded.error,
      });
    }

    instance.set(entry.key, JSON.stringify(encoded.data));
  };

  const removeStored: Storage<Schemas>["removeStored"] = (name) => {
    instance.remove(entries[name].key);
  };

  const useStored: Storage<Schemas>["useStored"] = (name) => {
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
      (next: Written<Schemas[typeof name]>) => {
        setStored(name, next);
      },
      [name],
    );

    return [value, setValue];
  };

  const createDeletion: Storage<Schemas>["createDeletion"] = (options) =>
    createDeletionOver(instance, entries, options);

  return { getStored, setStored, removeStored, useStored, createDeletion };
}
