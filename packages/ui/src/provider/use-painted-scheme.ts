import { useUniwind } from "uniwind";

/**
 * The colour scheme Uniwind paints, which a native view takes: `auto` would follow iOS instead. A
 * theme named anything but `dark` paints light.
 */
export function usePaintedScheme(): "light" | "dark" {
  const { theme } = useUniwind();
  return theme === "dark" ? "dark" : "light";
}
