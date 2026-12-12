import {
  addStockDatabase,
  approveFamilyDatabase,
  distributeDatabase,
  getMonthlyReportDatabase,
  importDatabaseState,
  loadDatabaseState,
  registerFamilyDatabase,
} from "../../../lib/database";
import { canApprove, parseSupervisorEmails } from "../../../lib/auth/roles";
import { getAuth } from "../../../lib/auth/server";

export const dynamic = "force-dynamic";

/** Actions only a supervisor may call, whatever the screen shows. */
const SUPERVISOR_ONLY_ACTIONS = new Set(["approve"]);

type SignedInUser = { email: string; name: string };

/**
 * The session is read from the request itself, so a volunteer cannot
 * approve by calling this server directly: the refusal happens here.
 */
async function getSignedInUser(): Promise<SignedInUser | null> {
  const { data: session } = await getAuth().getSession();
  const user = session?.user;
  if (!user || typeof user.email !== "string" || user.email.length === 0) {
    return null;
  }
  const name =
    typeof user.name === "string" && user.name.trim().length > 0
      ? user.name.trim()
      : user.email;
  return { email: user.email, name };
}

export async function GET() {
  try {
    const user = await getSignedInUser();
    if (!user) {
      return Response.json(
        { ok: false, error: "Sign in is required." },
        { status: 401 },
      );
    }
    const data = await loadDatabaseState();
    return Response.json({ ok: true, data });
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Database is unavailable.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSignedInUser();
    if (!user) {
      return Response.json(
        { ok: false, error: "Sign in is required." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const action = typeof body.action === "string" ? body.action : "";

    if (SUPERVISOR_ONLY_ACTIONS.has(action)) {
      const supervisors = parseSupervisorEmails(process.env.SUPERVISOR_EMAILS);
      if (!canApprove(user.email, supervisors)) {
        return Response.json(
          { ok: false, error: "Only a supervisor can approve families." },
          { status: 403 },
        );
      }
    }

    if (action === "import") {
      const data = await importDatabaseState(body.data);
      return Response.json({ ok: true, data });
    }

    if (action === "family") {
      const result = await registerFamilyDatabase(body.input);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ok: true, status: result.status, data });
    }

    if (action === "stock") {
      const result = await addStockDatabase(body.item, body.quantity);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ok: true, data });
    }

    if (action === "distribute") {
      const result = await distributeDatabase(body.cnic, body.date);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ...result, data });
    }

    if (action === "approve") {
      const result = await approveFamilyDatabase(body.cnic, user.name);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      return Response.json({
        ok: true,
        status: result.status,
        approvedBy: user.name,
        data: result.data,
      });
    }

    if (action === "report") {
      const report = await getMonthlyReportDatabase(body.month);
      return Response.json({ ok: true, report });
    }

    return Response.json(
      { ok: false, error: "Unsupported database action." },
      { status: 400 },
    );
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Database operation failed.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
