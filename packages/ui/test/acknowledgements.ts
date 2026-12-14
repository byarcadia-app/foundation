import { screen } from "@testing-library/react";

import type { Acknowledgement, Acknowledgements, AcknowledgementsLabels } from "#src/index.ts";

/** A work of the list, MIT and with its own text unless `overrides` say otherwise. */
export function work(name: string, overrides: Partial<Acknowledgement> = {}): Acknowledgement {
  return {
    name,
    versions: ["1.0.0"],
    licence: "MIT",
    holder: null,
    text: 0,
    standard: false,
    ...overrides,
  };
}

/** An app's `licences.json`, as `bascripts licences` writes it. */
export const licences: Acknowledgements = {
  works: [
    work("expo", { versions: ["55.0.1"], holder: "2015-present 650 Industries, Inc.", text: 1 }),
    work("react-native", { versions: ["0.81.0"], holder: "Meta Platforms, Inc.", text: 0 }),
    work("react-native", { versions: ["0.83.2"], holder: "Meta Platforms, Inc.", text: 0 }),
    work("suncalc", { versions: ["1.9.0"], holder: null, standard: true, text: 2 }),
    work("GeoNames", { versions: [], licence: "CC-BY-4.0", holder: "GeoNames", text: 3 }),
  ],
  texts: [
    "MIT License\n\nCopyright (c) Meta Platforms, Inc.\n\nPermission is hereby granted,\nfree of charge.",
    "The MIT License (MIT)\n\nCopyright (c) 2015-present 650 Industries, Inc.",
    "MIT License\n\nPermission is hereby granted.",
    "Creative Commons Attribution 4.0",
  ],
};

/** The app's words, as an app writes them from its translations. */
export const labels: AcknowledgementsLabels = {
  credit: (holder, licence) => `© ${holder} · ${licence}`,
  versions: (versions) =>
    `${versions.length === 1 ? "Version" : "Versions"} ${versions.join(", ")}`,
};

/** The content container of the scroll view drawn as `testId`. */
export function containerOf(testId: string): Element {
  const container = screen.getByTestId(testId).firstElementChild;
  if (container === null) {
    throw new Error("the scroll view draws no content container");
  }
  return container;
}
