import { createHaptics } from "@byarcadia-app/ui";
import * as Haptics from "expo-haptics";

import { captureException } from "@/infra/error-reporting";
import { getStored } from "@/infra/storage";

export const haptics = createHaptics({
  haptics: Haptics,
  isEnabled: () => getStored("hapticsEnabled"),
  onError: captureException,
});
