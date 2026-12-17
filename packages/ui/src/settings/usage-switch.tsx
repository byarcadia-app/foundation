import type { ReactNode } from "react";

import { reportRejection } from "#src/rethrow-later.ts";
import { useUi } from "#src/ui-provider.tsx";

import { SwitchRow } from "./settings-section.tsx";

export type UsageSwitchProps = {
  /** The row's words, such as "Share anonymous usage". */
  label: string;
  /** What VoiceOver adds after the name and the state. */
  hint?: string;
  /** The stored value, such as the app's `analyticsEnabled` entry. */
  value: boolean;
  /** The app's call that turns analytics on, which writes `value` before its first await. */
  onTurnOn: () => Promise<void>;
  /** The app's call that turns analytics off, which writes `value` before its first await. */
  onTurnOff: () => Promise<void>;
};

/**
 * The "Share anonymous usage" switch, a bare row the app puts in its own `SettingsSection`. It moves
 * only through `value`, which the app's calls write; a rejection goes to `UiProvider`'s `onError`.
 */
export function UsageSwitch({
  label,
  hint,
  value,
  onTurnOn,
  onTurnOff,
}: UsageSwitchProps): ReactNode {
  const { onError } = useUi("UsageSwitch");

  return (
    <SwitchRow
      label={label}
      {...(hint === undefined ? {} : { hint })}
      value={value}
      onToggle={(next) => {
        if (next) {
          onTurnOn().catch(reportRejection(onError, "ui.usageSwitch.turnOn"));
        } else {
          onTurnOff().catch(reportRejection(onError, "ui.usageSwitch.turnOff"));
        }
      }}
    />
  );
}
