/**
 * The session states a page can render, and the pure rule that folds a
 * session read into one of them.
 *
 * Pure rules only: no React, no database, no Next.js, no @neon/auth. That
 * keeps this file testable and lets the impure server code in `server.ts`
 * stay thin. When the auth or data service cannot be reached, the read
 * throws; `toDeskSession(null)` turns that into `unavailable` so a page can
 * show a clear message instead of crashing.
 */

import type { Role } from "./roles";

/** The signed-in person with their saved app role. */
export type SessionUser = {
  email: string;
  name: string;
  role: Role;
  status: "active" | "deactivated";
};

/** The result of reading the signed-in user, or a clear refusal. */
export type SessionOutcome =
  | { ok: true; user: SessionUser }
  | { ok: false; status: 401 | 403; error: string };

/** What a server page needs to decide what to render. */
export type DeskSession =
  | { kind: "ok"; user: SessionUser }
  | { kind: "signed-out" }
  | { kind: "deactivated"; error: string }
  | { kind: "unavailable" };

/**
 * Folds a session read into a renderable value. Pass `null` when reading the
 * session threw (the service was unreachable) — that becomes `unavailable`,
 * never a throw, so the desk degrades with a clear message.
 */
export function toDeskSession(outcome: SessionOutcome | null): DeskSession {
  if (outcome === null) {
    return { kind: "unavailable" };
  }
  if (outcome.ok) {
    return { kind: "ok", user: outcome.user };
  }
  return outcome.status === 401
    ? { kind: "signed-out" }
    : { kind: "deactivated", error: outcome.error };
}
