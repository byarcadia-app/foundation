/** The name of a table as SQL takes it, whatever characters it holds. */
export const quote = (name: string): string => `"${name.replaceAll('"', '""')}"`;
