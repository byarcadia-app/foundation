import type { LocalAuthenticationModule } from "#src/index.ts";

type PromptResult = Awaited<ReturnType<LocalAuthenticationModule["authenticateAsync"]>>;

/** Holds each prompt open until the test answers it, and counts the prompts the SDK was asked for. */
export function holdPrompts(device: LocalAuthenticationModule) {
  const answers: ((result: PromptResult) => void)[] = [];
  device.authenticateAsync = () =>
    new Promise((resolve) => {
      answers.push(resolve);
    });

  const answer = (result: PromptResult) => {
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
