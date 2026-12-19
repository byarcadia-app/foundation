import { describe, expect, it, vi } from "vite-plus/test";

import type { LocationPermission } from "#src/access/permission.ts";

import { createLatestRead } from "./create-latest-read.ts";

/** A read that starts as many answers as the test hands out, each settled by the test. */
function startedReads() {
  const reads: ReturnType<typeof deferred<LocationPermission>>[] = [];
  const read = () => {
    const next = deferred<LocationPermission>();
    reads.push(next);
    return next.promise;
  };
  const answer = (index: number, permission: LocationPermission) => {
    const target = reads[index];
    if (target === undefined) {
      throw new Error(`Read ${index} has not started`);
    }
    target.resolve(permission);
  };
  return { read, answer };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createLatestRead", () => {
  it("sets the answer of the later read when the older one answers last", async () => {
    const { read, answer } = startedReads();
    const onAnswer = vi.fn();
    const refresh = createLatestRead(read, onAnswer);

    const older = refresh();
    const later = refresh();
    answer(1, "granted");
    await later;
    answer(0, "denied");

    await expect(older).resolves.toBe("denied");
    await expect(later).resolves.toBe("granted");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("granted");
  });

  it("lets the later read's answer stand when the older one answers first", async () => {
    const { read, answer } = startedReads();
    const onAnswer = vi.fn();
    const refresh = createLatestRead(read, onAnswer);

    const older = refresh();
    const later = refresh();
    answer(0, "denied");
    await older;
    answer(1, "granted");
    await later;

    expect(onAnswer).toHaveBeenNthCalledWith(1, "denied");
    expect(onAnswer).toHaveBeenLastCalledWith("granted");
  });

  it("keeps the older answer when the later read fails", async () => {
    const { read, answer } = startedReads();
    const onAnswer = vi.fn();
    let first = true;
    const refresh = createLatestRead(() => {
      if (first) {
        first = false;
        return read();
      }
      return Promise.reject(new Error("No native module"));
    }, onAnswer);

    const older = refresh();
    await expect(refresh()).rejects.toThrow("No native module");
    answer(0, "granted");
    await older;

    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("granted");
  });

  it("sets the answer of a read that is the only one", async () => {
    const onAnswer = vi.fn();
    const refresh = createLatestRead(() => Promise.resolve("notAsked" as const), onAnswer);

    await refresh();

    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("notAsked");
  });

  it("rejects to its caller and sets nothing when the read fails", async () => {
    const onAnswer = vi.fn();
    const cause = new Error("No native module");
    const refresh = createLatestRead(() => Promise.reject(cause), onAnswer);

    await expect(refresh()).rejects.toBe(cause);
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
