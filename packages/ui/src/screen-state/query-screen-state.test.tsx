import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { ScreenQuery } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type Rows = readonly string[];

/** The app's words: the component holds none. */
const LOADING = "Reading";
const EMPTY = "No remarks yet";
const RETRY = "Try again";
const NOTICE = "Could not refresh";

/** A query result as the component takes it: a read that succeeded, unless a test says otherwise. */
function result(data: Rows | undefined, { isError = false, refetch = vi.fn() } = {}) {
  return { data, isError, refetch };
}

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

type Ui = Awaited<ReturnType<typeof launchApp>>["ui"];

/** What a test sets of the app's screen. */
type ScreenChoices = {
  isEmpty?: (rows: Rows) => boolean;
  noticePlacement?: "content";
};

/** The app's screen: its forms, its words and its content. */
function remarksScreen(
  { QueryScreenState }: Ui,
  query: ReturnType<typeof result>,
  { isEmpty = (rows) => rows.length === 0, noticePlacement }: ScreenChoices = {},
) {
  return (
    <QueryScreenState
      query={query}
      isEmpty={isEmpty}
      loading={<p>{LOADING}</p>}
      empty={<p>{EMPTY}</p>}
      failed={(retry) => (
        <button type="button" onClick={retry}>
          {RETRY}
        </button>
      )}
      refreshFailedNotice={NOTICE}
      {...(noticePlacement === undefined ? {} : { noticePlacement })}>
      {(rows, notice) => (
        <ul>
          <li>{rows.join(", ")}</li>
          {notice}
        </ul>
      )}
    </QueryScreenState>
  );
}

describe("QueryScreenState", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows the loading form only once a first read has taken 300 ms", async () => {
    const { ui } = await launchApp();
    vi.useFakeTimers();

    const { container } = render(remarksScreen(ui, result(undefined)));
    wait(299);

    expect(container.textContent).toBe("");

    wait(1);

    expect(container.textContent).toBe(LOADING);
  });

  test("never shows the loading form for a quick read", async () => {
    const { ui } = await launchApp();
    vi.useFakeTimers();

    const { container, rerender } = render(remarksScreen(ui, result(undefined)));
    wait(200);
    rerender(remarksScreen(ui, result(["Kate"])));
    wait(1000);

    expect(container.textContent).toBe("Kate");
    expect(vi.getTimerCount()).toBe(0);
  });

  test("waits again when a later read has no data to show, such as a retry", async () => {
    const { ui } = await launchApp();
    vi.useFakeTimers();
    const { container, rerender } = render(remarksScreen(ui, result(undefined)));
    wait(300);

    rerender(remarksScreen(ui, result(undefined, { isError: true })));
    rerender(remarksScreen(ui, result(undefined)));

    expect(container.textContent).toBe("");

    wait(300);

    expect(container.textContent).toBe(LOADING);
  });

  test("hands the data of a read to the content", async () => {
    const { ui } = await launchApp();

    const { container } = render(remarksScreen(ui, result(["Kate", "Ola"])));

    expect(container.textContent).toBe("Kate, Ola");
  });

  test("shows the empty form for data the app counts as empty", async () => {
    const { ui } = await launchApp();

    const { container } = render(remarksScreen(ui, result([])));

    expect(container.textContent).toBe(EMPTY);
  });

  test("shows the failed form when the first read fails, which reads again", async () => {
    const { ui } = await launchApp();
    const refetch = vi.fn();

    const { container } = render(remarksScreen(ui, result(undefined, { isError: true, refetch })));
    fireEvent.click(screen.getByRole("button", { name: RETRY }));

    expect(container.textContent).toBe(RETRY);
    // With no argument: TanStack Query's `refetch` would read a press event as its options.
    expect(refetch.mock.calls).toEqual([[]]);
  });

  test("shows the empty form for data with rows the app counts as none, such as no results", async () => {
    const { ui } = await launchApp();

    const { container } = render(
      remarksScreen(ui, result(["Kate"]), { isEmpty: (rows) => !rows.includes("Ola") }),
    );

    expect(container.textContent).toBe(EMPTY);
  });

  test("keeps the data on the screen when a refresh fails, and says so in a notice", async () => {
    const { ui } = await launchApp();
    const { rerender } = render(remarksScreen(ui, result(["Kate"])));
    const content = screen.getByText("Kate");
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(remarksScreen(ui, result(["Kate"], { isError: true })));

    expect(screen.getByRole("alert").textContent).toBe(NOTICE);
    // The same node, so a list keeps its scroll position.
    expect(screen.getByText("Kate")).toBe(content);

    rerender(remarksScreen(ui, result(["Kate"])));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Kate")).toBe(content);
  });

  test("keeps the empty form, with the notice, when the refresh of empty data fails", async () => {
    const { ui } = await launchApp();

    render(remarksScreen(ui, result([], { isError: true })));

    expect(screen.getByRole("alert").textContent).toBe(NOTICE);
    expect(screen.getByText(EMPTY)).toBeDefined();
    expect(screen.queryByRole("button", { name: RETRY })).toBeNull();
  });

  test("draws the notice ahead of the content, outside it", async () => {
    const { ui } = await launchApp();

    render(remarksScreen(ui, result(["Kate"], { isError: true })));

    expect(screen.getByRole("list").contains(screen.getByRole("alert"))).toBe(false);
    expect(screen.getByRole("list").previousElementSibling).toBe(screen.getByRole("alert"));
  });

  test("hands the notice to the content that places it, such as a list's header", async () => {
    const { ui } = await launchApp();

    render(remarksScreen(ui, result(["Kate"], { isError: true }), { noticePlacement: "content" }));

    // One notice, inside the content: nothing stands ahead of the list.
    expect(screen.getByRole("list").contains(screen.getByRole("alert"))).toBe(true);
    expect(screen.getByRole("list").previousElementSibling).toBeNull();
  });

  test("draws the notice itself over the empty form, which takes none", async () => {
    const { ui } = await launchApp();

    render(remarksScreen(ui, result([], { isError: true }), { noticePlacement: "content" }));

    expect(screen.getByRole("alert").textContent).toBe(NOTICE);
    expect(screen.getByText(EMPTY)).toBeDefined();
  });

  test("does not compile without its loading, empty and failed forms", async () => {
    const { ui } = await launchApp();
    const forms = {
      query: result([]),
      isEmpty: () => true,
      loading: null,
      empty: null,
      failed: () => null,
      refreshFailedNotice: NOTICE,
      children: () => null,
    };
    const { loading: _loading, ...withoutLoading } = forms;
    const { empty: _empty, ...withoutEmpty } = forms;
    const { failed: _failed, ...withoutFailed } = forms;

    expectTypeOf(<ui.QueryScreenState {...forms} />).not.toBeNever();
    // @ts-expect-error The loading form is required.
    expectTypeOf(<ui.QueryScreenState {...withoutLoading} />).not.toBeNever();
    // @ts-expect-error The empty form is required.
    expectTypeOf(<ui.QueryScreenState {...withoutEmpty} />).not.toBeNever();
    // @ts-expect-error The failed form is required.
    expectTypeOf(<ui.QueryScreenState {...withoutFailed} />).not.toBeNever();
  });

  test("takes a query library's result, a union whose data is missing in some shapes", () => {
    type Refetch = (options?: { cancelRefetch?: boolean }) => Promise<Rows>;
    type LibraryResult =
      | { status: "pending"; data: undefined; isError: false; refetch: Refetch }
      | { status: "error"; data: undefined; isError: true; refetch: Refetch }
      | { status: "error"; data: Rows; isError: true; refetch: Refetch }
      | { status: "success"; data: Rows; isError: false; refetch: Refetch };

    expectTypeOf<LibraryResult>().toExtend<ScreenQuery<Rows>>();
  });
});
