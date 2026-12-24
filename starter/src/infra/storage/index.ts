import { createStorage } from "@byarcadia-app/storage";
import { COLOR_SCHEMES } from "@byarcadia-app/ui";
import { createMMKV } from "react-native-mmkv";
import { z } from "zod";

// The one MMKV instance. Its `id` keeps this app's values apart from any other instance.
const mmkv = createMMKV({ id: "starter-storage" });

// Every stored value is declared here. A key string is part of what users have stored:
// renaming one leaves the value written under the old key behind.
export const { getStored, setStored, removeStored, useStored } = createStorage(mmkv, {
  colorScheme: {
    key: "@starter/color-scheme",
    schema: z.enum(COLOR_SCHEMES),
    default: "system",
  },
  hapticsEnabled: {
    key: "@starter/haptics-enabled",
    schema: z.boolean(),
    default: true,
  },
});
