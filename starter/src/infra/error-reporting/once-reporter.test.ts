import { expect, it } from "vitest";

import { onceReporter } from "./once-reporter";

type Report = [Error, { operation: string }];

const reporter = () => {
  const reports: Report[] = [];
  const report = onceReporter<string>((cause, context) => {
    reports.push([cause, context]);
  });

  return { reports, report };
};

it("reports nothing while a read holds", () => {
  const { reports, report } = reporter();

  report(null, "open");

  expect(reports).toEqual([]);
});

it("reports the error of a failed read under the operation", () => {
  const { reports, report } = reporter();
  const error = new Error("no such table");

  report(error, "open");

  expect(reports).toEqual([[error, { operation: "open" }]]);
});

it("reports one error once, however often it is handed over", () => {
  const { reports, report } = reporter();
  const error = new Error("no such table");

  report(error, "open");
  report(error, "open");
  report(error, "migrate");

  expect(reports).toHaveLength(1);
});

it("reports each new error", () => {
  const { reports, report } = reporter();
  const first = new Error("first");
  const second = new Error("second");

  report(first, "open");
  report(null, "open");
  report(second, "open");

  expect(reports.map(([cause]) => cause)).toEqual([first, second]);
});
