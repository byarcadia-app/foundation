import {
  type QueryClient,
  type QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

/**
 * The options of a write to the database, after which every read under `keys` is made again.
 * `onSuccess` starts the reads and does not return them, so `isPending` ends with the write, not
 * with the reads.
 */
export function writeOptions<Variables, Result>(
  queryClient: QueryClient,
  write: (variables: Variables) => Result,
  keys: readonly QueryKey[],
) {
  return {
    mutationFn: async (variables: Variables) => write(variables),
    onSuccess: () => {
      for (const queryKey of keys) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  };
}

/** A write to the database, after which every read under `keys` is made again. */
export function useWrite<Variables, Result>(
  write: (variables: Variables) => Result,
  keys: readonly QueryKey[],
) {
  return useMutation(writeOptions(useQueryClient(), write, keys));
}
