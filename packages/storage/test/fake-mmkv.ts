import type { StorageInstance } from "#src/index.ts";

type Value = Parameters<StorageInstance["set"]>[1];

const isString = (value: Value | undefined): value is string => typeof value === "string";

/** What a value takes in the file: the Package stores strings only. */
const written = (key: string, value: Value) => `${key}=${isString(value) ? value : "?"};`;

/** The smallest file MMKV maps, and the four bytes it opens with: the size of what is in use. */
const PAGE = 16 * 1024;
const HEADER = 4;

export type FakeMMKV = StorageInstance & {
  /** What the file on the device holds, the bytes no value uses any more among it. */
  readFile: () => string;
  /** The instance as an app finds it that closed now and opens again. */
  reopen: (onWrite?: () => void) => FakeMMKV;
};

type Disk = { values: Map<string, Value>; file: string; used: number };

/**
 * An in-memory MMKV instance that behaves as react-native-mmkv's `createMockMMKV` does. Its file is
 * MMKV 2.4.0's: a write appends, a full file is written anew, and `trim` only cuts the end off.
 */
export function createFakeMMKV(
  onWrite?: () => void,
  disk: Disk = { values: new Map(), file: " ".repeat(PAGE), used: 0 },
): FakeMMKV {
  const { values } = disk;
  const listeners = new Set<(key: string) => void>();
  let { file, used } = disk;

  const put = (at: number, text: string) => {
    file = file.slice(0, at) + text + file.slice(at + text.length);
    used = at + text.length;
  };

  const compact = () => {
    const live = [...values].map(([key, value]) => written(key, value)).join("");
    while (live.length + HEADER > file.length) {
      file += " ".repeat(file.length);
    }
    put(0, live);
  };

  const append = (text: string) => {
    if (used + text.length + HEADER > file.length) {
      compact();
    } else {
      put(used, text);
    }
  };

  const notify = (key: string) => {
    onWrite?.();
    for (const listener of listeners) {
      listener(key);
    }
  };

  return {
    get byteSize() {
      return used;
    },
    getString: (key) => {
      const value = values.get(key);
      return isString(value) ? value : undefined;
    },
    getAllKeys: () => [...values.keys()],
    set: (key, value) => {
      values.set(key, value);
      append(written(key, value));
      notify(key);
    },
    remove: (key) => {
      const isRemoved = values.delete(key);
      if (isRemoved) {
        append(`${key}=;`);
        notify(key);
      }
      return isRemoved;
    },
    trim: () => {
      if (file.length > PAGE) {
        compact();
        while (file.length > PAGE && file.length > (used + HEADER) * 2) {
          file = file.slice(0, file.length / 2);
        }
      }
      onWrite?.();
    },
    addOnValueChangedListener: (listener) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
    readFile: () => file,
    reopen: (onNextWrite) => createFakeMMKV(onNextWrite, { values: new Map(values), file, used }),
  };
}
