import { useWindowDimensions } from "react-native";

/** iOS reports the largest size before the AX ones, xxxLarge, as a font scale of about 1.35. */
const AX_FONT_SCALE = 1.5;

/** Whether Dynamic Type is at one of the AX sizes; each screen decides what it lays out there. */
export function useIsAx(): boolean {
  return useWindowDimensions().fontScale >= AX_FONT_SCALE;
}
