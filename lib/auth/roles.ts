/**
 * Login roles: admin, supervisor or volunteer.
 *
 * Pure rules only. No React, no database, no session code here.
 *
 * The environment lists only seed a role the first time an email is seen:
 * - ADMIN_EMAILS       (comma separated emails) seeds admins
 * - SUPERVISOR_EMAILS  (comma separated emails) seeds supervisors
 * A role saved in the app's user table always wins over both lists.
 */

export type Role = "admin" | "supervisor" | "volunteer";

/** One thing a role may do. The matrix below decides who may do it. */
export type Permission =
  | "family.register"
  | "family.approve"
  | "stock.add"
  | "distribution.prepare"
  | "distribution.direct"
  | "distribution.approve"
  | "report.view"
  | "data.import"
  | "user.manage"
  | "audit.view";

/** The single permission matrix. admin ⊇ supervisor ⊇ volunteer. */
const PERMISSION_MATRIX: Record<Permission, readonly Role[]> = {
  "family.register": ["admin", "supervisor", "volunteer"],
  "family.approve": ["admin", "supervisor"],
  "stock.add": ["admin", "supervisor"],
  "distribution.prepare": ["admin", "supervisor", "volunteer"],
  "distribution.direct": ["admin", "supervisor"],
  "distribution.approve": ["admin", "supervisor"],
  "report.view": ["admin", "supervisor"],
  "data.import": ["admin"],
  "user.manage": ["admin"],
  "audit.view": ["admin"],
};

/** May this role do this permission? Unknown roles and permissions say no. */
export function can(role: Role, permission: Permission): boolean {
  const allowed = PERMISSION_MATRIX[permission];
  if (!Array.isArray(allowed)) {
    return false;
  }
  return allowed.includes(role);
}

/** Splits SUPERVISOR_EMAILS or ADMIN_EMAILS into clean lowercase emails. */
function parseEmailList(raw: string | undefined | null): string[] {
  if (typeof raw !== "string") {
    return [];
  }

  const emails: string[] = [];
  for (const part of raw.split(",")) {
    const email = part.trim().toLowerCase();
    if (email.length > 0 && !emails.includes(email)) {
      emails.push(email);
    }
  }
  return emails;
}

/** Splits SUPERVISOR_EMAILS into clean lowercase emails. */
export function parseSupervisorEmails(
  raw: string | undefined | null,
): string[] {
  return parseEmailList(raw);
}

/** Splits ADMIN_EMAILS into clean lowercase emails. */
export function parseAdminEmails(raw: string | undefined | null): string[] {
  return parseEmailList(raw);
}

/**
 * Only a supervisor can approve. The comparison ignores letter case
 * and surrounding spaces. An empty email or an empty supervisor list
 * never approves.
 */
export function canApprove(
  email: string | undefined | null,
  supervisors: string[],
): boolean {
  if (typeof email !== "string") {
    return false;
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length === 0 || !Array.isArray(supervisors)) {
    return false;
  }
  return supervisors.some(
    (supervisor) =>
      typeof supervisor === "string" &&
      supervisor.trim().toLowerCase() === normalized,
  );
}

/**
 * The role a first-time visitor's email seeds from the environment:
 * admin beats supervisor, everyone else is a volunteer.
 * A saved role (from the app's user table) always wins when given.
 */
export function resolveRole(
  email: string | undefined | null,
  supervisors: string[],
  admins: string[],
  savedRole?: Role | null,
): Role {
  if (
    savedRole === "admin" ||
    savedRole === "supervisor" ||
    savedRole === "volunteer"
  ) {
    return savedRole;
  }
  if (typeof email !== "string") {
    return "volunteer";
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length === 0) {
    return "volunteer";
  }
  if (Array.isArray(admins) && admins.includes(normalized)) {
    return "admin";
  }
  if (canApprove(email, supervisors)) {
    return "supervisor";
  }
  return "volunteer";
}

/** The role of a signed-in user from the environment lists only. */
export function getRole(
  email: string | undefined | null,
  supervisors: string[],
): Role {
  return canApprove(email, supervisors) ? "supervisor" : "volunteer";
}

/**
 * An admin may change another user's account, never their own.
 * This keeps the desk from locking itself out (no self demotion,
 * no self deactivation).
 */
export function canManageUser(
  actorRole: Role,
  actorEmail: string,
  targetEmail: string,
): boolean {
  if (!can(actorRole, "user.manage")) {
    return false;
  }
  if (typeof actorEmail !== "string" || typeof targetEmail !== "string") {
    return false;
  }
  const actor = actorEmail.trim().toLowerCase();
  const target = targetEmail.trim().toLowerCase();
  if (actor.length === 0 || target.length === 0) {
    return false;
  }
  return actor !== target;
}
