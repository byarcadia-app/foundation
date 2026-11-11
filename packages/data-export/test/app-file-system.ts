import { vi } from "vite-plus/test";

import type { DataExportFileSystem } from "#src/index.ts";

type Directory = {
  readonly path: string;
  readonly exists: boolean;
  create: () => void;
  delete: () => void;
};
type PickerAnswer = { canceled: true } | { canceled: false; text: string };

/**
 * A fake of the app's expo-file-system module: an in-memory cache holding the directories and files
 * written to it, and a picker that answers with what a test sets.
 */
export function appFileSystem() {
  const disk = new Map<string, string>();
  const directories = new Set<string>();
  const failures: { create?: Error; createDirectory?: Error; write?: Error } = {};
  let answer: PickerAnswer = { canceled: true };

  class FakeDirectory {
    readonly path: string;

    constructor(parent: { readonly path: string } | undefined, name: string) {
      this.path = parent ? `${parent.path}${name}/` : name;
    }

    get exists() {
      return directories.has(this.path);
    }

    create = vi.fn(() => {
      if (failures.createDirectory) {
        throw failures.createDirectory;
      }
      directories.add(this.path);
    });

    delete = vi.fn(() => {
      directories.delete(this.path);
      for (const uri of disk.keys()) {
        if (uri.startsWith(this.path)) {
          disk.delete(uri);
        }
      }
    });
  }

  const cache: Directory = new FakeDirectory(undefined, "file:///cache/");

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

  const fileSystem: DataExportFileSystem<Directory> = {
    Directory: FakeDirectory,
    File,
    Paths: { cache },
  };

  return {
    fileSystem,
    File,
    /** The files in the cache, by uri. */
    disk,
    /** The directories in the cache, by path; the cache itself is not one of them. */
    directories,
    failCreateDirectory(error: Error) {
      failures.createDirectory = error;
    },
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
