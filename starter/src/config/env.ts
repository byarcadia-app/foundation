import { z } from "zod";

// Metro inlines only a literal `process.env.NAME`. A missing or malformed value reads as unset.
export const env = z
  .object({
    environment: z.enum(["development", "preview", "production"]).optional().catch(undefined),
    sentryDsn: z
      .string()
      .regex(/^https:\/\/\w+@\S+\/\d+$/)
      .optional()
      .catch(undefined),
    appStoreId: z.string().regex(/^\d+$/).optional().catch(undefined),
  })
  .parse({
    environment: process.env.EXPO_PUBLIC_ENVIRONMENT,
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    appStoreId: process.env.EXPO_PUBLIC_APP_STORE_ID,
  });
