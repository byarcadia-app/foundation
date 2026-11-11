/**
 * One serial queue: each step waits for the one before it. A rejection reaches the step's own
 * caller and the queue runs on. A step whose call never settles holds every step after it, since
 * the queue has no timeout.
 */
export function createQueue(): (step: () => Promise<void>) => Promise<void> {
  let pending: Promise<void> = Promise.resolve();

  return (step) => {
    const run = pending.then(step);
    pending = run.catch(() => undefined);
    return run;
  };
}
