import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { createReportOnce } from "#src/errors/report-error.ts";
import {
  ALLOW_ONCE_EXPIRED,
  createFakeLocation,
  DENIED,
  GRANTED,
  NOT_ASKED,
  RESTRICTED,
  WARSAW,
} from "#src/testing/fake-location.ts";

import { createDeviceLocation } from "./create-device-location.ts";

const TIMEOUT_MS = 10_000;

afterEach(() => {
  vi.useRealTimers();
});

describe("readLocationPermission", () => {
  it.each([
    ["granted", GRANTED, "granted"],
    ["never asked", NOT_ASKED, "notAsked"],
    ["an Allow Once that has expired", ALLOW_ONCE_EXPIRED, "notAsked"],
    ["denied", DENIED, "denied"],
    ["restricted, as by Screen Time", RESTRICTED, "denied"],
  ] as const)("reads %s as %s", async (_name, response, permission) => {
    const { readLocationPermission } = createDeviceLocation({
      location: createFakeLocation(response),
    });

    await expect(readLocationPermission()).resolves.toBe(permission);
  });

  it("rejects to the caller when the system would not say, and leaves onError alone", async () => {
    const onError = vi.fn();
    const location = createFakeLocation(GRANTED);
    const cause = new Error("No native module");
    location.readPermission = () => Promise.reject(cause);
    const { readLocationPermission } = createDeviceLocation({ location, onError });

    await expect(readLocationPermission()).rejects.toBe(cause);
    expect(onError).not.toHaveBeenCalled();
  });
});

describe("requestLocationPermission", () => {
  it("shows the dialog when never asked, and resolves the answer", async () => {
    const location = createFakeLocation(NOT_ASKED);
    location.answer = DENIED;
    const { requestLocationPermission } = createDeviceLocation({ location });

    await expect(requestLocationPermission()).resolves.toBe("denied");
    expect(location.requests).toBe(1);
  });

  it("asks again once an Allow Once has expired", async () => {
    const location = createFakeLocation(ALLOW_ONCE_EXPIRED);
    const { requestLocationPermission } = createDeviceLocation({ location });

    await expect(requestLocationPermission()).resolves.toBe("granted");
    expect(location.requests).toBe(1);
  });

  it.each([
    ["granted", GRANTED, "granted"],
    ["denied", DENIED, "denied"],
    ["restricted", RESTRICTED, "denied"],
  ] as const)("shows no dialog when %s", async (_name, response, permission) => {
    const location = createFakeLocation(response);
    const { requestLocationPermission } = createDeviceLocation({ location });

    await expect(requestLocationPermission()).resolves.toBe(permission);
    expect(location.requests).toBe(0);
  });
});

describe("readPosition", () => {
  it("reads the position with the permission", async () => {
    const { readPosition } = createDeviceLocation({ location: createFakeLocation(GRANTED) });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).resolves.toEqual({
      status: "read",
      ...WARSAW,
    });
  });

  it.each([
    ["never asked", NOT_ASKED],
    ["an expired Allow Once", ALLOW_ONCE_EXPIRED],
    ["denied", DENIED],
    ["restricted", RESTRICTED],
  ] as const)("reads nothing when %s", async (_name, response) => {
    const location = createFakeLocation(response);
    const position = vi.fn(location.position);
    location.position = position;
    const { readPosition } = createDeviceLocation({ location });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).resolves.toEqual({
      status: "noPermission",
    });
    expect(position).not.toHaveBeenCalled();
  });

  it("reads the permission again after a reading: a late position does not outlive a refusal", async () => {
    const location = createFakeLocation(GRANTED);
    location.position = () => {
      location.permission = DENIED;
      return Promise.resolve({ coords: WARSAW });
    };
    const { readPosition } = createDeviceLocation({ location });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).resolves.toEqual({
      status: "noPermission",
    });
  });

  it("reads a reading refused because the permission just went as no permission", async () => {
    const location = createFakeLocation(GRANTED);
    location.position = () => {
      location.permission = DENIED;
      return Promise.reject(new Error("Not authorized"));
    };
    const { readPosition } = createDeviceLocation({ location });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).resolves.toEqual({
      status: "noPermission",
    });
  });

  it("rejects with the reading's cause when the phone has no position", async () => {
    const location = createFakeLocation(GRANTED);
    const cause = new Error("No fix");
    location.position = () => Promise.reject(cause);
    const { readPosition } = createDeviceLocation({ location });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).rejects.toBe(cause);
  });

  it("rejects with the reading's cause when the permission would not read after it", async () => {
    const location = createFakeLocation(GRANTED);
    const cause = new Error("No fix");
    location.position = () => {
      location.readPermission = () => Promise.reject(new Error("No native module"));
      return Promise.reject(cause);
    };
    const { readPosition } = createDeviceLocation({ location });

    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).rejects.toBe(cause);
  });

  it("rejects once the timeout passes, so a reading with no fix does not hold the next one back", async () => {
    vi.useFakeTimers();
    const location = createFakeLocation(GRANTED);
    location.position = () => new Promise(() => {});
    const { readPosition } = createDeviceLocation({ location });

    const reading = readPosition({ timeoutMs: TIMEOUT_MS });
    const settled = vi.fn();
    reading.catch(settled);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(reading).rejects.toThrow("timed out");

    location.position = () => Promise.resolve({ coords: WARSAW });
    await expect(readPosition({ timeoutMs: TIMEOUT_MS })).resolves.toEqual({
      status: "read",
      ...WARSAW,
    });
  });
});

describe("readPosition timeout over the permission reads", () => {
  it("rejects within the timeout when the first permission read never answers", async () => {
    vi.useFakeTimers();
    const location = createFakeLocation(GRANTED);
    const position = vi.fn(location.position);
    location.position = position;
    location.readPermission = () => new Promise(() => {});
    const { readPosition } = createDeviceLocation({ location });

    const reading = readPosition({ timeoutMs: TIMEOUT_MS });
    const settled = vi.fn();
    reading.catch(settled);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(reading).rejects.toThrow("timed out");
    expect(position).not.toHaveBeenCalled();
  });

  it("rejects within the timeout when the permission read after the position never answers", async () => {
    vi.useFakeTimers();
    const location = createFakeLocation(GRANTED);
    location.position = () => {
      location.readPermission = () => new Promise(() => {});
      return Promise.resolve({ coords: WARSAW });
    };
    const { readPosition } = createDeviceLocation({ location });

    const reading = readPosition({ timeoutMs: TIMEOUT_MS });
    const settled = vi.fn();
    reading.catch(settled);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(reading).rejects.toThrow("timed out");
  });

  it("rejects within the timeout when the permission read after a failed position never answers", async () => {
    vi.useFakeTimers();
    const location = createFakeLocation(GRANTED);
    location.position = () => {
      location.readPermission = () => new Promise(() => {});
      return Promise.reject(new Error("No fix"));
    };
    const { readPosition } = createDeviceLocation({ location });

    const reading = readPosition({ timeoutMs: TIMEOUT_MS });
    const settled = vi.fn();
    reading.catch(settled);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS);

    await expect(reading).rejects.toThrow("timed out");
  });
});

describe("createReportOnce", () => {
  it("hands a failure to onError once for each operation, not at every return to the foreground", () => {
    const onError = vi.fn();
    const report = createReportOnce(onError);
    const first = new Error("first");

    report(first, "readPermission");
    report(new Error("second"), "readPermission");

    expect(onError).toHaveBeenCalledExactlyOnceWith(first, { operation: "readPermission" });
  });

  it("drops the failure without onError", () => {
    const report = createReportOnce(undefined);

    expect(() => {
      report(new Error("dropped"), "readPermission");
    }).not.toThrow();
  });

  it("rethrows a throw from onError on a later task", () => {
    vi.useFakeTimers();
    const thrown = new Error("from onError");
    const report = createReportOnce(() => {
      throw thrown;
    });

    report(new Error("cause"), "readPermission");

    expect(() => vi.runAllTimers()).toThrow(thrown);
  });
});
