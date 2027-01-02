import * as z from "zod/mini";

/** What the app keeps in its storage. */
export type BackupState = {
  /** The person's choice; `null` until they are asked, and nothing is saved before a `true`. */
  isEnabled: boolean | null;
  /** Names this install's own copies, so no other device overwrites them. */
  installId: string | null;
  /** When the last copy was handed to the cloud, in epoch milliseconds. */
  savedAt: number | null;
  /** The data changed since the last copy, or that copy did not finish: a launch tries again. */
  isPending: boolean;
  /** The data from before the last restore may still be on the device. */
  canUndoRestore: boolean;
  /** Tells the rows of a restore whose `onRestored` has not returned, for the next launch. */
  restoreId: number | null;
  /**
   * An undo whose `onRestored` has not returned, for the next launch: `id` tells its rows, and
   * `isEnabled` is the switch it returns to.
   */
  unfinishedUndo: { id: number; isEnabled: boolean | null } | null;
};

/**
 * The state as the app's storage entry parses it. A state stored without `restoreId` or
 * `unfinishedUndo` reads it as `null`, nothing under way.
 */
export const backupStateSchema: z.ZodMiniType<BackupState> = z.object({
  isEnabled: z.nullable(z.boolean()),
  installId: z.nullable(z.string()),
  savedAt: z.nullable(z.number()),
  isPending: z.boolean(),
  canUndoRestore: z.boolean(),
  restoreId: z.prefault(z.nullable(z.number()), null),
  unfinishedUndo: z.prefault(
    z.nullable(z.object({ id: z.number(), isEnabled: z.nullable(z.boolean()) })),
    null,
  ),
});

/** The state of an install that was never asked: the default of the app's storage entry. */
export const DEFAULT_BACKUP_STATE: BackupState = {
  isEnabled: null,
  installId: null,
  savedAt: null,
  isPending: false,
  canUndoRestore: false,
  restoreId: null,
  unfinishedUndo: null,
};
