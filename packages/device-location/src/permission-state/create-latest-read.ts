/**
 * Reads through `read` and hands each answer to `onAnswer`, unless a later read has answered
 * already. A read that answers after a later one still resolves to its own caller and leaves
 * `onAnswer` alone; an older answer still stands while the later read is pending or has failed.
 */
export function createLatestRead<T>(
  read: () => Promise<T>,
  onAnswer: (answer: T) => void,
): () => Promise<T> {
  let started = 0;
  let applied = 0;
  return async () => {
    started += 1;
    const mine = started;
    const answer = await read();
    if (mine > applied) {
      applied = mine;
      onAnswer(answer);
    }
    return answer;
  };
}
