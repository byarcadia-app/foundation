import { expect, it, vi } from "vitest";

import { readsAsOne } from "./reads-as-one";

const read = (error: Error | null = null) => ({
  isError: error !== null,
  error,
  refetch: vi.fn(async () => ({})),
});

it("has not failed while each of the reads holds, or there is none", () => {
  expect(readsAsOne([read(), read()])).toMatchObject({ isError: false, error: null });
  expect(readsAsOne([])).toMatchObject({ isError: false, error: null });
});

it("fails once one of the reads has, with the first error there is", () => {
  const first = new Error("first");
  const second = new Error("second");

  expect(readsAsOne([read(), read(first), read(second)])).toMatchObject({
    isError: true,
    error: first,
  });
});

it("reads again what failed, and nothing else", async () => {
  const held = read();
  const failed = [read(new Error("first")), read(new Error("second"))];

  await readsAsOne([held, ...failed]).refetch();

  expect(held.refetch).not.toHaveBeenCalled();
  expect(failed.map(({ refetch }) => refetch.mock.calls.length)).toEqual([1, 1]);
});
