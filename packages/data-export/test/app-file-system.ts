import { vi } from "vite-plus/test";

import type { DataExportFileSystem } from "#src/index.ts";

type Directory = { readonly path: string };
type PickerAnswer = { canceled: true } | { canceled: false; text: string };

/**
 * A fake of the app's expo-file-system module: an in-memory cache directory holding the files
 * written to it, and a picker that answers with what a test sets.
 */
export function appFileSystem() {
  const disk = new Map<string, string>();
  const cache: Directory = { path: "file:///cache/" };
  const failures: { create?: Error; write?: Error } = {};
  let answer: PickerAnswer = { canceled: true };

  class File {
    readonly uri: string;

    constructor(directory: Directory, name: string) {
      this.uri = `${directory.path}${name}`;
    }

    get exists() {
      return disk.has(this.uri);
    }

    create = vi.fn(() => {
      if (failures.create) {
        throw failures.create;
      }
      disk.set(this.uri, "");
    });

    write = vi.fn((content: string) => {
      if (failures.write) {
        throw failures.write;
      }
      disk.set(this.uri, content);
    });

    delete = vi.fn(() => {
      disk.delete(this.uri);
    });

    static pickFileAsync = vi.fn(() => {
      const current = answer;
      return Promise.resolve(
        current.canceled
          ? { canceled: true as const }
          : { canceled: false as const, result: { text: () => Promise.resolve(current.text) } },
      );
    });
  }

  const fileSystem: DataExportFileSystem<Directory> = { File, Paths: { cache } };

  return {
    fileSystem,
    File,
    /** The files in the cache, by uri. */
    disk,
    failCreate(error: Error) {
      failures.create = error;
    },
    failWrite(error: Error) {
      failures.write = error;
    },
    pickCancels() {
      answer = { canceled: true };
    },
    pickReturns(text: string) {
      answer = { canceled: false, text };
    },
  };
}
