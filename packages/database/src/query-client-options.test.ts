import { onlineManager, useMutation, useQuery } from "@tanstack/react-query";
import { act, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { renderWithClient } from "#test/render-with-client.tsx";

/** Reads one query the way a screen does. */
function renderQuery(queryFn: () => string[]) {
  return renderWithClient(() => useQuery({ queryKey: ["items"], queryFn }));
}

describe("createQueryClientOptions", () => {
  it("runs a query while onlineManager reports offline", async () => {
    // An app that wires `onlineManager` to NetInfo for a network API reports offline here.
    onlineManager.setOnline(false);

    const { result } = renderQuery(() => ["Milk"]);

    await waitFor(() => {
      expect(result.current.data).toEqual(["Milk"]);
    });
  });

  it("settles a failing query in error after one call", async () => {
    const queryFn = vi.fn((): string[] => {
      throw new Error("no such table: items");
    });

    const { result } = renderQuery(queryFn);

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("runs a mutation while onlineManager reports offline", async () => {
    onlineManager.setOnline(false);
    const { result } = renderWithClient(() =>
      useMutation({ mutationFn: (title: string) => Promise.resolve(`added ${title}`) }),
    );

    act(() => {
      result.current.mutate("Milk");
    });

    await waitFor(() => {
      expect(result.current.data).toBe("added Milk");
    });
  });
});
