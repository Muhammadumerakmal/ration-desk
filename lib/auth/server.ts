import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";
import {
  can,
  parseAdminEmails,
  parseSupervisorEmails,
  resolveRole,
  type Permission,
} from "./roles";
import {
  ensureAppUserDatabase,
  getAppUserDatabase,
  type AppUser,
} from "../database";
import {
  toDeskSession,
  type DeskSession,
  type SessionOutcome,
  type SessionUser,
} from "./session";

export type { DeskSession, SessionOutcome, SessionUser };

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

/**
 * Reads the session, then the saved user row. The first sight of an email
 * seeds its role from ADMIN_EMAILS / SUPERVISOR_EMAILS; a saved row always
 * wins afterwards. A deactivated account is refused even with a valid
 * session. Database failures are thrown so the route answers 500.
 */
export async function getSessionUser(): Promise<SessionOutcome> {
  const { data: session } = await getAuth().getSession();
  const authUser = session?.user;
  if (
    !authUser ||
    typeof authUser.email !== "string" ||
    authUser.email.length === 0
  ) {
    return { ok: false, status: 401, error: "Sign in is required." };
  }

  const email = authUser.email.toLowerCase();
  const name =
    typeof authUser.name === "string" && authUser.name.trim().length > 0
      ? authUser.name.trim()
      : authUser.email;

  let appUser: AppUser | null = await getAppUserDatabase(email);
  if (!appUser) {
    const seededRole = resolveRole(
      email,
      parseSupervisorEmails(process.env.SUPERVISOR_EMAILS),
      parseAdminEmails(process.env.ADMIN_EMAILS),
    );
    appUser = await ensureAppUserDatabase(email, name, seededRole);
  }

  if (appUser.status !== "active") {
    return {
      ok: false,
      status: 403,
      error: "This account has been deactivated. Ask an administrator to reactivate it.",
    };
  }

  return {
    ok: true,
    user: { email, name, role: appUser.role, status: appUser.status },
  };
}

/**
 * The single server gate: session, then permission. Returns either the
 * signed-in user or a ready 401/403 response. Hiding UI is never security.
 */
export async function requirePermission(permission: Permission): Promise<
  { ok: true; user: SessionUser } | { ok: false; response: Response }
> {
  let outcome: SessionOutcome;
  try {
    outcome = await getSessionUser();
  } catch {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          error:
            "The desk data service is unreachable right now. Try again shortly.",
        },
        { status: 503 },
      ),
    };
  }
  if (!outcome.ok) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, error: outcome.error },
        { status: outcome.status },
      ),
    };
  }
  if (!can(outcome.user.role, permission)) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, error: "Your role does not allow this action." },
        { status: 403 },
      ),
    };
  }
  return { ok: true, user: outcome.user };
}

/**
 * The session a server page should render, never throwing. A Neon outage
 * (auth or data service unreachable) becomes `{ kind: "unavailable" }`, so a
 * page can show a clear message instead of crashing with an unhandled error.
 */
export async function loadSessionUser(): Promise<DeskSession> {
  let outcome: SessionOutcome | null = null;
  try {
    outcome = await getSessionUser();
  } catch {
    outcome = null;
  }
  return toDeskSession(outcome);
}
