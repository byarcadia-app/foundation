import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { z } from "zod";

import { createStorage, type DeletionOptions, type DeletionStep } from "#src/index.ts";
import { createFakeMMKV, type FakeMMKV } from "#test/fake-mmkv.ts";

const MARK = "@app/deletion";
const SECRET = "zebra";

const entries = {
  nickname: { key: "@app/nickname", schema: z.string(), default: "" },
  colorScheme: { key: "@app/color-scheme", schema: z.string(), default: "system" },
};

type Options = DeletionOptions<keyof typeof entries>;

const owners: Options["owners"] = { nickname: "person", colorScheme: "app" };

/** A device: its MMKV instance, and what the app's steps delete elsewhere. */
type Device = { mmkv: FakeMMKV; elsewhere: Set<string> };

const everything = ["files", "rows"];

/** A device a person has used, with a key an earlier release of the app left behind. */
function usedDevice(colorScheme = "dark"): Device {
  const mmkv = createFakeMMKV();
  const { setStored } = createStorage(mmkv, entries);
  setStored("colorScheme", colorScheme);
  // Long enough to stand in the file far behind what the app keeps, once it is trimmed.
  setStored("nickname", `${SECRET} `.repeat(100_000));
  setStored("nickname", `${SECRET}!`);
  mmkv.set("@app/of-an-earlier-release", SECRET);

  return { mmkv, elsewhere: new Set(everything) };
}

/** The app opened on `device`, with what it calls noted in order. */
function launch({ mmkv, elsewhere }: Device, broken: Partial<Options> = {}) {
  const log: string[] = [];
  const note = (what: string) => {
    log.push(mmkv.getString(MARK) === undefined ? `${what}, unmarked` : what);
  };
  const storage = createStorage(mmkv, entries);
  const deletion = storage.createDeletion({
    markKey: MARK,
    owners,
    stop: () => {
      note("stop");
    },
    resume: () => {
      note("resume");
    },
    steps: everything.map((name) => ({
      name,
      run: () => {
        note(name);
        elsewhere.delete(name);
      },
    })),
    report: (step) => new Error(`failed at ${step}`),
    ...broken,
  });

  return { ...storage, ...deletion, log };
}

/** The app closed now and opened again: what it kept in memory is gone. */
const reopened = ({ mmkv, elsewhere }: Device): Device => ({
  mmkv: mmkv.reopen(),
  elsewhere: new Set(elsewhere),
});

/** A step the app closes in: it never settles. */
const quitsIn = (name: string): DeletionStep => ({ name, run: () => new Promise(() => {}) });

const failing = (name: string): DeletionStep => ({
  name,
  run: () => {
    throw new Error("no");
  },
});

/** All of the person's data is gone, and nothing of the app's. */
function expectDeleted({ mmkv, elsewhere }: Device, colorScheme = "dark"): void {
  expect([...elsewhere]).toEqual([]);
  expect(mmkv.getAllKeys()).toEqual(["@app/color-scheme"]);
  expect(mmkv.getString("@app/color-scheme")).toBe(JSON.stringify(colorScheme));
  expect(mmkv.readFile()).not.toContain(SECRET);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("a deletion", () => {
  it("stops the work, runs the steps in order, then removes the stored values and the mark", async () => {
    const device = usedDevice();
    const { run, isUnfinished, log, getStored } = launch(device);
    expect(device.mmkv.readFile()).toContain(SECRET);

    await run();

    expect(log).toEqual(["stop", "files", "rows"]);
    expectDeleted(device);
    expect(getStored("nickname")).toBe("");
    expect(isUnfinished()).toBe(false);
  });

  it.each([1, 10_000, 40_000, 300_000])(
    "overwrites the removed bytes behind %i kept ones",
    async (length) => {
      const colorScheme = "d".repeat(length);
      const device = usedDevice(colorScheme);

      await launch(device).run();

      expectDeleted(device, colorScheme);
    },
  );

  it("never removes or writes a value of the app", async () => {
    const device = usedDevice();
    const { run } = launch(device);
    const changed: string[] = [];
    device.mmkv.addOnValueChangedListener((key) => changed.push(key));

    await run();

    expect(changed).toContain("@app/nickname");
    expect(changed).not.toContain("@app/color-scheme");
  });

  it("is one deletion when it is asked for twice", async () => {
    const { run, log } = launch(usedDevice());

    await Promise.all([run(), run()]);

    expect(log).toEqual(["stop", "files", "rows"]);
  });

  it("runs with neither `stop` nor `resume`", async () => {
    const device = usedDevice();
    const { createDeletion } = createStorage(device.mmkv, entries);
    const options = { markKey: MARK, owners, report: () => new Error("failed") };

    await createDeletion({ ...options, steps: [] }).run();
    await expect(
      createDeletion({
        ...options,
        steps: [{ name: "rows", run: () => Promise.reject(new Error("no")) }],
      }).run(),
    ).rejects.toThrow("failed");

    expect(device.mmkv.getAllKeys()).toEqual(["@app/color-scheme"]);
  });
});

describe("a quit", () => {
  it("at any write or step is finished by the next launch", async () => {
    const { mmkv, elsewhere } = usedDevice();
    const moments: Device[] = [];
    const device: Device = { mmkv: mmkv.reopen(() => remember()), elsewhere };
    const remember = () => moments.push(reopened(device));
    const steps = everything.map((name) => ({
      name,
      run: () => {
        elsewhere.delete(name);
        remember();
      },
    }));

    await launch(device, { stop: () => void remember(), steps }).run();

    // The mark, the stop, two steps, two removals, four calls on the bytes and the mark's removal.
    expect(moments).toHaveLength(11);
    for (const moment of moments) {
      const next = launch(moment);
      if (next.isUnfinished()) {
        await next.run();
        expect(next.log).toEqual(["stop", "files", "rows"]);
      }
      expectDeleted(moment);
      expect(launch(moment).isUnfinished()).toBe(false);
    }
  });

  it("leaves a mark that outlives the stored values", async () => {
    const device = usedDevice();
    const marks: (string | undefined)[] = [];
    device.mmkv.addOnValueChangedListener((key) => {
      if (key !== MARK) {
        marks.push(device.mmkv.getString(MARK));
      }
    });

    await launch(device).run();

    expect(marks.length).toBeGreaterThan(0);
    expect(new Set(marks)).toEqual(new Set(["1"]));
  });

  it("reads a mark that is no count as a deletion under way", async () => {
    const device = usedDevice();
    device.mmkv.set(MARK, "true");
    const { run, isUnfinished } = launch(device);

    expect(isUnfinished()).toBe(true);
    await run();

    expectDeleted(device);
  });

  it("in the same step at three launches gives the deletion up at the fourth", async () => {
    let device = usedDevice();
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const closed = launch(device, { steps: [quitsIn("rows")] });
      expect(closed.isUnfinished()).toBe(attempt > 1);
      void closed.run();
      await vi.waitFor(() => {
        expect(closed.log).toEqual(["stop"]);
      });
      device = reopened(device);
    }

    const { run, isUnfinished, log } = launch(device);
    expect(isUnfinished()).toBe(true);
    await expect(run()).rejects.toThrow("failed at attempts");

    expect(log).toEqual(["resume, unmarked"]);
    expect(isUnfinished()).toBe(false);
    expect(device.elsewhere.size).toBe(2);

    // The person may ask again, and has three attempts again.
    void launch(device, { steps: [quitsIn("rows")] }).run();
    await vi.waitFor(() => {
      expect(device.mmkv.getString(MARK)).toBe("1");
    });
  });
});

describe("a step that fails", () => {
  it("clears the mark, resumes the work and leaves the stored values", async () => {
    const device = usedDevice();
    const { run, log, getStored } = launch(device, { steps: [failing("files"), failing("rows")] });

    await expect(run()).rejects.toThrow("failed at files");

    expect(log).toEqual(["stop", "resume, unmarked"]);
    expect(getStored("nickname")).toBe(`${SECRET}!`);
    expect(launch(reopened(device)).isUnfinished()).toBe(false);
  });

  it("rejects with the app's own error, made from the cause", async () => {
    const cause = new Error(SECRET);
    const report = vi.fn<Options["report"]>(() => new Error("told"));
    const { run } = launch(usedDevice(), { stop: () => Promise.reject(cause), report });

    await expect(run()).rejects.toEqual(new Error("told"));

    expect(report).toHaveBeenCalledExactlyOnceWith("stop", cause);
  });

  it("can run again", async () => {
    const device = usedDevice();
    let isBroken = true;
    const { run } = launch(device, {
      steps: [
        {
          name: "files",
          run: () => {
            if (isBroken) {
              throw new Error("no");
            }
            device.elsewhere.clear();
          },
        },
      ],
    });
    await expect(run()).rejects.toThrow("failed at files");
    isBroken = false;

    await run();

    expectDeleted(device);
  });

  it("deletes nothing when the mark cannot be written", async () => {
    const device = usedDevice();
    const { run, log } = launch({
      ...device,
      mmkv: {
        ...device.mmkv,
        set: () => {
          throw new Error("The disk is full");
        },
      },
    });

    await expect(run()).rejects.toThrow("failed at mark");

    expect(log).toEqual(["resume, unmarked"]);
    expect(device.elsewhere.size).toBe(2);
  });

  it("still rejects with the report when `resume` throws, which reaches a later task", async () => {
    vi.useFakeTimers();
    const { run } = launch(usedDevice(), {
      steps: [failing("files")],
      resume: () => {
        throw new Error("no way back");
      },
    });

    await expect(run()).rejects.toThrow("failed at files");

    expect(() => vi.runAllTimers()).toThrow("no way back");
  });
});

describe("a stored value MMKV does not remove", () => {
  it("fails the deletion", async () => {
    const device = usedDevice();
    const { run, isUnfinished } = launch({
      ...device,
      mmkv: {
        ...device.mmkv,
        remove: (key) => key !== "@app/nickname" && device.mmkv.remove(key),
      },
    });

    await expect(run()).rejects.toThrow("failed at stored values");

    expect(isUnfinished()).toBe(false);
  });
});

describe("a `report` that throws", () => {
  it("leaves the rejection as it is, and reaches a later task", async () => {
    vi.useFakeTimers();
    const { run, log } = launch(usedDevice(), {
      steps: [failing("files")],
      report: () => {
        throw new Error("no report");
      },
    });

    await expect(run()).rejects.toThrow('The deletion failed at "files".');

    expect(log).toEqual(["stop", "resume, unmarked"]);
    expect(() => vi.runAllTimers()).toThrow("no report");
  });
});

describe("the options", () => {
  it("name an owner for each stored value", () => {
    const { createDeletion } = createStorage(createFakeMMKV(), entries);
    expect(() =>
      createDeletion({
        markKey: MARK,
        // @ts-expect-error: `colorScheme` has no owner, so a new stored value does not compile.
        owners: { nickname: "person" },
        steps: [],
        report: () => new Error("failed"),
      }),
    ).not.toThrow();
  });

  it("refuse a mark under the key of a stored value", () => {
    expect(() => launch(usedDevice(), { markKey: "@app/nickname" })).toThrow('"nickname"');
  });
});
