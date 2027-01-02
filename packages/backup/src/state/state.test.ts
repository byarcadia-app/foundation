import { expect, it } from "vite-plus/test";
import * as z from "zod/mini";

import { backupStateSchema, DEFAULT_BACKUP_STATE } from "#src/index.ts";

const saved = {
  isEnabled: true,
  installId: "myd6lmiahwmddcp6",
  savedAt: 1798819356466,
  isPending: false,
  canUndoRestore: true,
  restoreId: 41,
  unfinishedUndo: { id: 42, isEnabled: null },
};

it("reads a stored state as it was written", () => {
  expect(z.parse(backupStateSchema, saved)).toEqual(saved);
  expect(z.parse(backupStateSchema, DEFAULT_BACKUP_STATE)).toEqual(DEFAULT_BACKUP_STATE);
});

it("reads a state stored without restoreId as one with no restore under way", () => {
  const { restoreId: _, ...older } = saved;

  expect(z.parse(backupStateSchema, older)).toEqual({ ...older, restoreId: null });
});

it("reads a state stored without unfinishedUndo as one with no undo under way", () => {
  const { unfinishedUndo: _, ...older } = saved;

  expect(z.parse(backupStateSchema, older)).toEqual({ ...older, unfinishedUndo: null });
});

it("refuses a state that lacks the person's choice", () => {
  const { isEnabled: _, ...broken } = saved;

  expect(z.safeParse(backupStateSchema, broken).success).toBe(false);
});

it("starts as an install that was never asked", () => {
  expect(DEFAULT_BACKUP_STATE).toEqual({
    isEnabled: null,
    installId: null,
    savedAt: null,
    isPending: false,
    canUndoRestore: false,
    restoreId: null,
    unfinishedUndo: null,
  });
});
