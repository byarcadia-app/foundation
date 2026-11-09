type ShareResult = { action: "sharedAction" | "dismissedAction" };

let onShare: (options: { url?: string }) => Promise<ShareResult> = () =>
  Promise.resolve({ action: "sharedAction" });

/** The slice of react-native the Package touches: the share sheet, which a test drives. */
export const Share = {
  sharedAction: "sharedAction",
  dismissedAction: "dismissedAction",
  share: (options: { url?: string }): Promise<ShareResult> => onShare(options),
};

/** Replaces what the share sheet does for the next calls: resolves, rejects, or inspects the file. */
export function onShareSheet(handler: (options: { url?: string }) => Promise<ShareResult>) {
  onShare = handler;
}

export function resetShareSheet() {
  onShare = () => Promise.resolve({ action: "sharedAction" });
}
