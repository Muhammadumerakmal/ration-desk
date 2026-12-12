"use client";

import { createAuthClient } from "@neon/auth/next";

/** Browser-side auth client. Talks to /api/auth/[...path]. */
export const authClient = createAuthClient();
