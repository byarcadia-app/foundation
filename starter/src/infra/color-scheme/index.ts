import { createColorScheme } from "@byarcadia-app/ui";

import { getStored, setStored } from "@/infra/storage";

export const { applyStoredColorScheme, useColorScheme } = createColorScheme({
  read: () => getStored("colorScheme"),
  write: (scheme) => setStored("colorScheme", scheme),
});
