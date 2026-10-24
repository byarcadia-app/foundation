#!/usr/bin/env bash
# SessionStart hook: clone or update every repository references/AGENTS.md lists and say where each
# stands. Never fails the session: when the sync fails, a clone stays where it was and a line says so.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
out="$(node scripts/references-sync.ts 2>&1)"
status=$?
printf '%s\n' "$out"
if [ "$status" -ne 0 ]; then
  echo "references:sync failed: a clone stays where it was, a missing one stays missing. Run pnpm references:sync before relying on one."
fi
exit 0
