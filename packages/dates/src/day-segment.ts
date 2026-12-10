/** The device's calendar day as `YYYY-MM-DD`, for a route segment or a key. */
export function daySegment(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

/** A `YYYY-MM-DD` segment read back as that day at local midnight, or `null` for anything else, such as a day that does not exist. */
export function dayOfSegment(segment: string): Date | null {
  const parsed = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(segment);

  if (parsed === null) {
    return null;
  }

  const [year, month, day] = [Number(parsed[1]), Number(parsed[2]), Number(parsed[3])];
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}
