/** The month as `YYYY-MM`, for a route segment or a key. */
export function monthSegment(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** A `YYYY-MM` segment read back as its month's first day at midnight, or `null` for anything else. */
export function monthOfSegment(segment: string): Date | null {
  const parsed = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(segment);

  return parsed === null ? null : new Date(Number(parsed[1]), Number(parsed[2]) - 1, 1);
}
