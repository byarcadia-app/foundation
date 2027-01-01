import { queryClientOptions } from "@byarcadia-app/database";
import { QueryClient } from "@tanstack/react-query";

export { readsAsOne } from "./reads-as-one";

/** Module scope: a client made inside a component drops the whole cache on every remount. */
export const queryClient = new QueryClient(queryClientOptions);
