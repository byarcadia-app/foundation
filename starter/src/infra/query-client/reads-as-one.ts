type Read = {
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<object>;
};

/**
 * Several reads as one, which has failed once one of them has. `refetch` reads only the failed
 * ones again, so "Try Again" leaves what holds alone.
 */
export function readsAsOne(reads: readonly Read[]) {
  const failed = reads.filter((read) => read.isError);

  return {
    isError: failed.length > 0,
    error: failed[0]?.error ?? null,
    refetch: () => Promise.all(failed.map((read) => read.refetch())),
  };
}
