type Version = [major: number, minor: number, patch: number];

/** -1, 0 or 1 as `a` comes before, equals or comes after `b`. */
function compare(a: Version, b: Version): number {
  for (const [index, part] of a.entries()) {
    const other = b[index] ?? 0;
    if (part !== other) {
      return part < other ? -1 : 1;
    }
  }
  return 0;
}

/** An exact `x.y.z` version; any other form throws. */
function parseVersion(version: string): Version {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (match === null) {
    throw new Error(`Not an exact \`x.y.z\` version: ${version}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/**
 * Whether the exact `version` lies in `range`: alternatives joined by `||`, each `^x.y.z` or
 * `>=x.y[.z]`, the forms the peer ranges of catalog entries use. The version holds when any
 * alternative holds. Any other form throws, so a new one gets handled on purpose.
 */
export function satisfies(version: string, range: string): boolean {
  const parsed = parseVersion(version);
  // Parse every alternative, so an unparsed one throws even after an earlier one holds.
  const results = range
    .split("||")
    .map((alternative) => satisfiesAlternative(parsed, alternative.trim()));
  return results.some(Boolean);
}

function satisfiesAlternative(parsed: Version, range: string): boolean {
  const caret = /^\^(\d+\.\d+\.\d+)$/.exec(range)?.[1];
  if (caret !== undefined) {
    const floor = parseVersion(caret);
    const [floorMajor, floorMinor, floorPatch] = floor;
    // The first part that is not 0 may not move: 0.x moves by patch only, 0.0.x not at all.
    const ceiling: Version =
      floorMajor > 0
        ? [floorMajor + 1, 0, 0]
        : floorMinor > 0
          ? [0, floorMinor + 1, 0]
          : [0, 0, floorPatch + 1];
    return compare(parsed, floor) >= 0 && compare(parsed, ceiling) < 0;
  }
  const atLeast = /^>=(\d+)\.(\d+)(?:\.(\d+))?$/.exec(range);
  if (atLeast !== null) {
    const floor: Version = [Number(atLeast[1]), Number(atLeast[2]), Number(atLeast[3] ?? 0)];
    return compare(parsed, floor) >= 0;
  }
  throw new Error(`A peer range of a form this check does not parse: ${range}`);
}
