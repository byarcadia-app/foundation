import { createContext } from "react";
import type { SharedValue } from "react-native-reanimated";

/** The content's vertical scroll offset, which a floating `ScreenLayout` gives its `header`. */
export const HeaderScrollContext = createContext<SharedValue<number> | null>(null);
