import type { NextRequest } from "next/server";
import { getAuth } from "./lib/auth/server";

/**
 * Every page except sign-in and sign-up needs a signed-in user.
 * Signed-out visitors are sent to the sign-in page.
 * API routes check the session themselves and answer with JSON.
 */
export default function proxy(request: NextRequest) {
  return getAuth().middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: [
    "/((?!api|auth/sign-in|auth/sign-up|_next/static|_next/image|favicon.ico).+)",
  ],
};
