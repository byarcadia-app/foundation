/**
 * One serial queue: each step waits for the one before it. A rejection reaches the step's own
 * caller and the queue runs on. A step whose call never settles holds every step after it, since
 * the queue has no timeout.
 */
export function createQueue(): <Result>(step: () => Promise<Result>) => Promise<Result> {
  let pending: Promise<unknown> = Promise.resolve();

  return <Result>(step: () => Promise<Result>): Promise<Result> => {
    const run = pending.then(step);
    pending = run.catch(() => undefined);
    return run;
  };
}

/** A writer's shared parts: the factory's one queue, and the permission read without the dialog. */
export type WriterContext = {
  enqueue: <Result>(step: () => Promise<Result>) => Promise<Result>;
  hasReminderPermission: () => Promise<boolean>;
};
