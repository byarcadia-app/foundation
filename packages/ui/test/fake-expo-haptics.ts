import type { HapticsModule } from "#src/index.ts";

export type FakeExpoHaptics = HapticsModule & {
  /** What the device played, in order: `impact:<style>`, `notification:<type>` or `selection`. */
  played: string[];
  /** While set, every call rejects with it and plays nothing, as on a build without the module. */
  failure: Error | null;
};

/** expo-haptics on a device: each call answers on a later microtask, as a native call does. */
export function createFakeExpoHaptics(): FakeExpoHaptics {
  const play = async (feedback: string) => {
    await Promise.resolve();
    if (fake.failure) {
      throw fake.failure;
    }
    fake.played.push(feedback);
  };

  const fake: FakeExpoHaptics = {
    // The styles and types the Package plays, spelled as expo-haptics' enums spell them.
    ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" },
    NotificationFeedbackType: { Success: "success", Warning: "warning", Error: "error" },
    played: [],
    failure: null,
    impactAsync: (style) => play(`impact:${style}`),
    notificationAsync: (type) => play(`notification:${type}`),
    selectionAsync: () => play("selection"),
  };
  return fake;
}
