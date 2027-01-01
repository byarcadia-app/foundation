/** One copy in the cloud, read from its name alone: nothing is downloaded to list it. */
export type BackupFile = {
  path: string;
  /** Epoch milliseconds. */
  createdAt: number;
  installId: string;
  /** The `when` of the last migration the copy holds. */
  schemaVersion: number;
};

// The name is a contract: every copy ever written is found by it, whichever version wrote it.
const NAME = /^backup_(\d+)_([a-z0-9]+)_(\d+)\.db$/;

export function backupPath({
  createdAt,
  installId,
  schemaVersion,
}: Omit<BackupFile, "path">): string {
  return `/backup_${createdAt}_${installId}_${schemaVersion}.db`;
}

/** The copies among the names of the folder, newest first; any other file is left out. */
export function parseBackups(names: readonly string[]): BackupFile[] {
  const backups = names.flatMap((name) => {
    const [, createdAt, installId, schemaVersion] = NAME.exec(name) ?? [];
    if (createdAt === undefined || installId === undefined || schemaVersion === undefined) {
      return [];
    }
    return [
      {
        path: `/${name}`,
        createdAt: Number(createdAt),
        installId,
        schemaVersion: Number(schemaVersion),
      },
    ];
  });
  return backups.sort((a, b) => b.createdAt - a.createdAt);
}
