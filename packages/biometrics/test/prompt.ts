import type { LocalAuthenticationResult } from "expo-local-authentication";

import { fakeLocalAuthentication } from "#src/testing/index.ts";

/** Holds each prompt open until the test answers it, and counts the prompts the SDK was asked for. */
export function holdPrompts() {
  const answers: ((result: LocalAuthenticationResult) => void)[] = [];
  fakeLocalAuthentication.authenticateAsync = () =>
    new Promise((resolve) => {
      answers.push(resolve);
    });

  const answer = (result: LocalAuthenticationResult) => {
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
    cancel: () => answer({ success: false, error: "user_cancel" }),
  };
}
