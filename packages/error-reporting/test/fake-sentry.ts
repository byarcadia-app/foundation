import type * as Sentry from "@sentry/react-native";
import { vi } from "vite-plus/test";

/** The slice of `@sentry/react-native` the reporter calls. */
export const captureException = vi.fn<typeof Sentry.captureException>();
