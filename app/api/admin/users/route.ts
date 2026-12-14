import { canManageUser, type Role } from "../../../../lib/auth/roles";
import { getAuth, requirePermission } from "../../../../lib/auth/server";
import {
  createAppUserDatabase,
  getAppUserDatabase,
  listUsersDatabase,
  setAppUserRoleDatabase,
  setAppUserStatusDatabase,
  writeAuditDatabase,
} from "../../../../lib/database";
import { serviceUnavailable } from "../../../../lib/http";

export const dynamic = "force-dynamic";

const ROLES: readonly Role[] = ["admin", "supervisor", "volunteer"];
const STATUSES = ["active", "deactivated"] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AuthAdminResult = {
  data?: unknown;
  error?: { message?: string } | null;
};

async function countActiveAdmins(): Promise<number> {
  const users = await listUsersDatabase();
  return users.filter(
    (user) => user.role === "admin" && user.status === "active",
  ).length;
}

/** List every saved user (admin only). */
export async function GET() {
  const gate = await requirePermission("user.manage");
  if (!gate.ok) {
    return gate.response;
  }
  try {
    const users = await listUsersDatabase();
    return Response.json({ ok: true, users });
  } catch (error) {
    return serviceUnavailable(error);
  }
}

/**
 * Create a user: the sign-in account through the auth admin API (the
 * caller's own admin session is forwarded), then the saved app user.
 * Nothing is saved when either step refuses.
 */
export async function POST(request: Request) {
  const gate = await requirePermission("user.manage");
  if (!gate.ok) {
    return gate.response;
  }
  const actor = gate.user;

  const body = await request.json();
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role: Role | "" =
    typeof body.role === "string" && ROLES.includes(body.role as Role)
      ? (body.role as Role)
      : "";

  if (!EMAIL_PATTERN.test(email)) {
    return Response.json(
      { ok: false, error: "Enter a valid email address." },
      { status: 400 },
    );
  }
  if (name.length === 0) {
    return Response.json(
      { ok: false, error: "Name is required." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return Response.json(
      { ok: false, error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (role === "") {
    return Response.json(
      { ok: false, error: "Choose a valid role." },
      { status: 400 },
    );
  }

  const existing = await getAppUserDatabase(email);
  if (existing) {
    return Response.json(
      { ok: false, error: "An account with this email already exists." },
      { status: 400 },
    );
  }

  const auth = getAuth() as unknown as {
    admin?: {
      createUser?: (opts: unknown) => Promise<AuthAdminResult>;
    };
  };
  if (!auth.admin?.createUser) {
    return Response.json(
      { ok: false, error: "User creation is not available right now." },
      { status: 500 },
    );
  }

  const created = await auth.admin.createUser({
    email,
    password,
    name,
    headers: {
      cookie: request.headers.get("cookie") ?? "",
      origin: request.headers.get("origin") ?? new URL(request.url).origin,
    },
  });
  if (created?.error) {
    const message =
      typeof created.error.message === "string" &&
      created.error.message.length > 0
        ? created.error.message
        : "The sign-in account was refused.";
    return Response.json(
      { ok: false, error: `Could not create the sign-in account: ${message}` },
      { status: 400 },
    );
  }

  try {
    const user = await createAppUserDatabase({ email, name, role });
    await writeAuditDatabase(actor.email, "user.create", email, role);
    return Response.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error.";
    return Response.json(
      {
        ok: false,
        error: `The sign-in account exists but the profile could not be saved: ${message}`,
      },
      { status: 500 },
    );
  }
}

/** Change a user's role and/or status (admin only, never yourself). */
export async function PATCH(request: Request) {
  const gate = await requirePermission("user.manage");
  if (!gate.ok) {
    return gate.response;
  }
  const actor = gate.user;

  const body = await request.json();
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length === 0) {
    return Response.json(
      { ok: false, error: "An account email is required." },
      { status: 400 },
    );
  }

  if (!canManageUser(actor.role, actor.email, email)) {
    return Response.json(
      { ok: false, error: "You cannot change your own account." },
      { status: 403 },
    );
  }

  const wantsRole = Object.prototype.hasOwnProperty.call(body, "role");
  const wantsStatus = Object.prototype.hasOwnProperty.call(body, "status");
  if (!wantsRole && !wantsStatus) {
    return Response.json(
      { ok: false, error: "Nothing to change." },
      { status: 400 },
    );
  }

  let target = await getAppUserDatabase(email);
  if (!target) {
    return Response.json(
      { ok: false, error: "This account does not exist." },
      { status: 404 },
    );
  }

  if (wantsRole) {
    if (
      typeof body.role !== "string" ||
      !ROLES.includes(body.role as Role)
    ) {
      return Response.json(
        { ok: false, error: "Choose a valid role." },
        { status: 400 },
      );
    }
    const nextRole = body.role as Role;
    if (target.role === "admin" && nextRole !== "admin") {
      if ((await countActiveAdmins()) <= 1) {
        return Response.json(
          {
            ok: false,
            error: "At least one active administrator must remain.",
          },
          { status: 400 },
        );
      }
    }
    const updated = await setAppUserRoleDatabase(email, nextRole);
    if (!updated) {
      return Response.json(
        { ok: false, error: "This account does not exist." },
        { status: 404 },
      );
    }
    target = updated;
    await writeAuditDatabase(actor.email, "user.role", email, nextRole);
  }

  if (wantsStatus) {
    if (
      typeof body.status !== "string" ||
      !STATUSES.includes(body.status as (typeof STATUSES)[number])
    ) {
      return Response.json(
        { ok: false, error: "Status must be active or deactivated." },
        { status: 400 },
      );
    }
    const nextStatus = body.status as (typeof STATUSES)[number];
    if (nextStatus === "deactivated" && target.role === "admin") {
      if ((await countActiveAdmins()) <= 1) {
        return Response.json(
          {
            ok: false,
            error: "At least one active administrator must remain.",
          },
          { status: 400 },
        );
      }
    }
    const updated = await setAppUserStatusDatabase(email, nextStatus);
    if (!updated) {
      return Response.json(
        { ok: false, error: "This account does not exist." },
        { status: 404 },
      );
    }
    target = updated;
    await writeAuditDatabase(actor.email, "user.status", email, nextStatus);
  }

  return Response.json({ ok: true, user: target });
}
