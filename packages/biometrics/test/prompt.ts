import type { LocalAuthenticationModule } from "#src/index.ts";

/** Holds each prompt open until the test answers it, and counts the prompts the SDK was asked for. */
export function holdPrompts(device: LocalAuthenticationModule) {
  const answers: ((result: { success: boolean }) => void)[] = [];
  device.authenticateAsync = () =>
    new Promise((resolve) => {
      answers.push(resolve);
    });

  const answer = (result: { success: boolean }) => {
    const resolve = answers.at(-1);
    if (resolve === undefined) {
      throw new Error("No prompt is open.");
    }
    resolve(result);
  };

  return {
    /** How many prompts the SDK was asked for. */
    count: () => answers.length,
    succeed: () => answer({ success: true }),
    cancel: () => answer({ success: false }),
  };
}
