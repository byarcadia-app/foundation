import { Linking } from "react-native";

import { reportThrow } from "#src/provider/rethrow-later.ts";
import type { UiErrorHandler } from "#src/provider/ui-modules.ts";
import type { UiOperation } from "#src/provider/ui-operation.ts";

/** The calls the Package makes on the app's expo-application module, which the app passes in whole. */
export type ApplicationModule = {
  nativeApplicationVersion: string | null;
  nativeBuildVersion: string | null;
};

/** The installed app's version and build, as "Version 1.4 (37)" prints them. */
export type AppVersion = {
  version: string;
  build: string;
};

/** The version and build of the installed app; `1.0` and `1` where the platform has none, as on web. */
export function appVersion(application: ApplicationModule): AppVersion {
  return {
    version: application.nativeApplicationVersion ?? "1.0",
    build: application.nativeBuildVersion ?? "1",
  };
}

/** The App Store's page that opens on writing a review of the app with this id. */
export function reviewUrl(appStoreId: string): string {
  return `itms-apps://apps.apple.com/app/id${appStoreId}?action=write-review`;
}

/** The App Store's page of the app with this id, the link a share carries. */
export function storeUrl(appStoreId: string): string {
  return `https://apps.apple.com/app/id${appStoreId}`;
}

export type SupportMail = {
  address: string;
  subject: string;
  /** The app's body, given the version and the build as `1.4 (37)`. */
  body: (version: string) => string;
  /** From `appVersion`. */
  version: AppVersion;
};

/** A `mailto:` to support whose body names the version and the build that wrote. */
export function supportMailUrl({ address, subject, body, version }: SupportMail): string {
  const text = body(`${version.version} (${version.build})`);
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

/** What `onError` receives as `operation` when `onUnavailable` throws, as ADR 0007 names it. */
const UNAVAILABLE_OPERATION: UiOperation = "ui.openMail.unavailable";
/** What `onError` receives as `operation` when iOS cannot open `openOutside`'s page. */
const OPEN_OUTSIDE_OPERATION: UiOperation = "ui.openOutside.open";

export type OpenMailOptions = {
  /**
   * Told when no mail account answers, which is no fault of the app, such as to show the address
   * in an alert, so the tap is never silent.
   */
  onUnavailable: () => void;
  /** Told of a throw from `onUnavailable`; without it the throw is rethrown on a later task. */
  onError?: UiErrorHandler;
};

/** Opens a `mailto:` URL, such as `supportMailUrl`'s; it resolves once iOS has answered. */
export async function openMail(
  url: string,
  { onUnavailable, onError }: OpenMailOptions,
): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    try {
      onUnavailable();
    } catch (cause) {
      reportThrow(onError, cause, UNAVAILABLE_OPERATION);
    }
  }
}

/**
 * Opens a page outside the app, such as `reviewUrl`'s or the app's privacy policy. A page iOS cannot
 * open is the platform's answer, which nobody awaits: it goes to `onError`, and is dropped without
 * one, since a rethrow would end the app in a release build (ADR 0007).
 */
export function openOutside(url: string, onError?: UiErrorHandler): void {
  Linking.openURL(url).catch((cause: unknown) => {
    if (onError === undefined) {
      return;
    }
    reportThrow(onError, cause, OPEN_OUTSIDE_OPERATION);
  });
}
