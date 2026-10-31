import type { StorageInstance } from "#src/index.ts";

type Value = Parameters<StorageInstance["set"]>[1];

const isString = (value: Value | undefined): value is string => typeof value === "string";

/**
 * An in-memory MMKV instance that behaves as `createMockMMKV` in react-native-mmkv does for the
 * calls the Package makes: a set or a remove tells every listener its key, and `getString` misses
 * on a key that holds no string.
 */
export function createFakeMMKV(): StorageInstance {
  const values = new Map<string, Value>();
  const listeners = new Set<(key: string) => void>();

  const notify = (key: string) => {
    for (const listener of listeners) {
      listener(key);
    }
  };

  return {
    getString: (key) => {
      const value = values.get(key);
      return isString(value) ? value : undefined;
    },
    set: (key, value) => {
      values.set(key, value);
      notify(key);
    },
    remove: (key) => {
      const isRemoved = values.delete(key);
      if (isRemoved) {
        notify(key);
      }
      return isRemoved;
    },
    addOnValueChangedListener: (listener) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
  };
}
