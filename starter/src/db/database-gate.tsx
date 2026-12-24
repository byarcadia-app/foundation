import { MigrationGate, type Migrations } from "@byarcadia-app/database";
import { CrashScreen } from "@byarcadia-app/ui";
import * as SplashScreen from "expo-splash-screen";
import type { ReactNode } from "react";

import { captureException } from "@/infra/error-reporting";
import { i18n } from "@/localization";

import { db } from "./client";

// No table yet, so no migration. drizzle-kit writes `migrations/migrations.js` with the first one:
// import its default export in place of this constant.
const migrations: Migrations = { journal: { entries: [] }, migrations: {} };

/** Holds the tree back until the database is migrated; sits outside the query provider. */
export function DatabaseGate({ children }: { children: ReactNode }) {
  return (
    <MigrationGate
      db={db}
      migrations={migrations}
      onError={(cause, { operation }) => {
        captureException(cause, { operation });

        // The gate renders the error screen in place of the children, so nothing in them hides it.
        if (operation === "migrate") {
          void SplashScreen.hideAsync();
        }
      }}
      // No retry: a second migration in the same session fails the same way.
      renderError={() => (
        <CrashScreen
          title={i18n.t("database.error.title")}
          message={i18n.t("database.error.message")}
        />
      )}>
      {children}
    </MigrationGate>
  );
}
