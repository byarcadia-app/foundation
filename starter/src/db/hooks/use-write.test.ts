import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { expect, it } from "vitest";

import { writeOptions } from "./use-write";

const readOnce = async (queryClient: QueryClient, key: string[]) =>
  queryClient.query({ queryKey: key, queryFn: () => "rows" });

const isStale = (queryClient: QueryClient, key: string[]) =>
  queryClient.getQueryState(key)?.isInvalidated;

it("runs the write with its variables and answers with its result", async () => {
  const queryClient = new QueryClient();
  const seen: number[] = [];
  const observer = new MutationObserver(
    queryClient,
    writeOptions(
      queryClient,
      (id: number) => {
        seen.push(id);
        return `row ${id}`;
      },
      [],
    ),
  );

  await expect(observer.mutate(7)).resolves.toBe("row 7");
  expect(seen).toEqual([7]);
});

it("reads again every query under each of its keys once the write has landed", async () => {
  const queryClient = new QueryClient();
  await readOnce(queryClient, ["items", "list", "1"]);
  await readOnce(queryClient, ["lists"]);
  await readOnce(queryClient, ["settings"]);
  const observer = new MutationObserver(
    queryClient,
    writeOptions(queryClient, () => "done", [["items"], ["lists"]]),
  );

  await observer.mutate(undefined);

  expect(isStale(queryClient, ["items", "list", "1"])).toBe(true);
  expect(isStale(queryClient, ["lists"])).toBe(true);
  expect(isStale(queryClient, ["settings"])).toBe(false);
});

it("rejects with what the write threw and reads nothing again", async () => {
  const queryClient = new QueryClient();
  await readOnce(queryClient, ["items"]);
  const observer = new MutationObserver(
    queryClient,
    writeOptions(queryClient, (): string => {
      throw new Error("disk full");
    }, [["items"]]),
  );

  await expect(observer.mutate(undefined)).rejects.toThrow("disk full");
  expect(isStale(queryClient, ["items"])).toBe(false);
});

it("ends with the write, not with the reads it starts", async () => {
  const queryClient = new QueryClient();
  const read = new QueryObserver(queryClient, {
    queryKey: ["items"],
    // A read that never lands: a write that waited for it would never end.
    queryFn: () => new Promise<string>(() => {}),
  });
  const unsubscribe = read.subscribe(() => {});
  const observer = new MutationObserver(
    queryClient,
    writeOptions(queryClient, () => "done", [["items"]]),
  );

  await expect(observer.mutate(undefined)).resolves.toBe("done");

  unsubscribe();
});
