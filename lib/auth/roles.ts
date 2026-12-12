/**
 * Login roles: supervisor or volunteer.
 *
 * Pure rules only. No React, no database, no session code here.
 * The supervisor list comes from the SUPERVISOR_EMAILS environment
 * variable (comma separated emails).
 */

export type Role = "supervisor" | "volunteer";

/** Splits SUPERVISOR_EMAILS into clean lowercase emails. */
export function parseSupervisorEmails(
  raw: string | undefined | null,
): string[] {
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

/** The role of a signed-in user. */
export function getRole(
  email: string | undefined | null,
  supervisors: string[],
): Role {
  return canApprove(email, supervisors) ? "supervisor" : "volunteer";
}
