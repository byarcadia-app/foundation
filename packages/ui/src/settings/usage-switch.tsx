import type { ReactNode } from "react";

import { reportThrow } from "#src/provider/rethrow-later.ts";
import type { UiErrorHandler } from "#src/provider/ui-modules.ts";
import type { UiOperation } from "#src/provider/ui-operation.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { SwitchRow } from "./settings-section.tsx";
import type { SwitchOffColors, SwitchOnColors } from "./use-switch-colors.ts";

/** Runs the app's call, and sends a throw or a rejection of it on as `reportThrow` does. */
function callReported(
  call: () => Promise<void>,
  onError: UiErrorHandler | undefined,
  operation: UiOperation,
): void {
  const report = (cause: unknown) => {
    reportThrow(onError, cause, operation);
  };
  try {
    call().catch(report);
  } catch (cause) {
    report(cause);
  }
}

export type UsageSwitchProps = {
  /** The row's words, such as "Share anonymous usage". */
  label: string;
  /** What VoiceOver adds after the name and the state. */
  hint?: string;
  /** The track and the thumb of the off switch, as `SwitchRow` takes them. */
  offColors?: SwitchOffColors;
  /** The track and the thumb of the on switch, as `SwitchRow` takes them. */
  onColors?: SwitchOnColors;
  /** The stored value, such as the app's `analyticsEnabled` entry. */
  value: boolean;
  /** The app's call that turns analytics on, which writes `value` before its first await. */
  onTurnOn: () => Promise<void>;
  /** The app's call that turns analytics off, which writes `value` before its first await. */
  onTurnOff: () => Promise<void>;
  /** On the pressable of the row: the automation id, such as `settings.usage`. */
  testID?: string;
};

/**
 * The "Share anonymous usage" switch, a bare row the app puts in its own `SettingsSection`. It moves
 * only through `value`, which the app's calls write; a rejection goes to `UiProvider`'s `onError`.
 */
export function UsageSwitch({
  label,
  hint,
  offColors,
  onColors,
  value,
  onTurnOn,
  onTurnOff,
  testID,
}: UsageSwitchProps): ReactNode {
  const { onError } = useUi("UsageSwitch");

  return (
    <SwitchRow
      label={label}
      {...(hint === undefined ? {} : { hint })}
      {...(offColors === undefined ? {} : { offColors })}
      {...(onColors === undefined ? {} : { onColors })}
      {...(testID === undefined ? {} : { testID })}
      value={value}
      onToggle={(next) => {
        if (next) {
          callReported(onTurnOn, onError, "ui.usageSwitch.turnOn");
        } else {
          callReported(onTurnOff, onError, "ui.usageSwitch.turnOff");
        }
      }}
    />
  );
}
