import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";

let instance: NeonAuth | undefined;

/**
 * The single server-side auth instance (Managed Better Auth).
 * It is created on first use so that `npm run build` works without
 * environment variables, and so a missing configuration fails loudly
 * on the first request instead of shipping an insecure default.
 */
export function getAuth(): NeonAuth {
  if (instance === undefined) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    const secret = process.env.NEON_AUTH_COOKIE_SECRET;
    if (!baseUrl || !secret) {
      throw new Error(
        "NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set in the environment.",
      );
    }
    instance = createNeonAuth({
      baseUrl,
      cookies: { secret },
    });
  }
  return instance;
}
