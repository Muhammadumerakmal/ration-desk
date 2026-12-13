import {
  addStockDatabase,
  approveDistributionDatabase,
  approveFamilyDatabase,
  distributeDatabase,
  getMonthlyReportDatabase,
  importDatabaseState,
  loadDatabaseState,
  prepareDistributionDatabase,
  registerFamilyDatabase,
  rejectDistributionDatabase,
  writeAuditDatabase,
} from "../../../lib/database";
import {
  getSessionUser,
  requirePermission,
  type SessionUser,
} from "../../../lib/auth/server";
import type { Permission } from "../../../lib/auth/roles";

export const dynamic = "force-dynamic";

/** Every action and the permission its caller must have (RB10). */
const ACTION_PERMISSIONS: Record<string, Permission> = {
  family: "family.register",
  stock: "stock.add",
  distribute: "distribution.direct",
  prepare: "distribution.prepare",
  approve: "family.approve",
  "approve-distribution": "distribution.approve",
  "reject-distribution": "distribution.approve",
  report: "report.view",
  import: "data.import",
};

/** Audit writes must never hide a successful action from the caller. */
async function audit(
  user: SessionUser,
  action: string,
  target: string,
  detail?: string,
): Promise<void> {
  try {
    await writeAuditDatabase(user.email, action, target, detail);
  } catch (error) {
    console.error("Audit write failed:", error);
  }
}

export async function GET() {
  try {
    const outcome = await getSessionUser();
    if (!outcome.ok) {
      return Response.json(
        { ok: false, error: outcome.error },
        { status: outcome.status },
      );
    }
    const data = await loadDatabaseState();
    return Response.json({
      ok: true,
      data,
      role: outcome.user.role,
      email: outcome.user.email,
      name: outcome.user.name,
    });
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Database is unavailable.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = typeof body.action === "string" ? body.action : "";
    const permission = ACTION_PERMISSIONS[action];
    if (!permission) {
      return Response.json(
        { ok: false, error: "Unsupported database action." },
        { status: 400 },
      );
    }

    const gate = await requirePermission(permission);
    if (!gate.ok) {
      return gate.response;
    }
    const user = gate.user;

    if (action === "import") {
      const data = await importDatabaseState(body.data);
      await audit(user, "data.import", "database");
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
      await audit(
        user,
        "stock.add",
        String(body.item),
        `quantity ${body.quantity}`,
      );
      const data = await loadDatabaseState();
      return Response.json({ ok: true, data });
    }

    if (action === "distribute") {
      const result = await distributeDatabase(body.cnic, body.date);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      await audit(user, "distribution.direct", body.cnic, result.slip);
      const data = await loadDatabaseState();
      return Response.json({ ...result, data });
    }

    if (action === "prepare") {
      const result = await prepareDistributionDatabase(
        body.cnic,
        body.date,
        user.name,
      );
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      await audit(user, "distribution.prepare", body.cnic, result.slip);
      return Response.json({ ...result });
    }

    if (action === "approve") {
      const result = await approveFamilyDatabase(body.cnic, user.name);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      await audit(user, "family.approve", body.cnic);
      return Response.json({
        ok: true,
        status: result.status,
        approvedBy: user.name,
        data: result.data,
      });
    }

    if (action === "approve-distribution") {
      const result = await approveDistributionDatabase(
        body.cnic,
        body.date,
        user.name,
      );
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      await audit(user, "distribution.approve", body.cnic, result.slip);
      return Response.json({ ...result });
    }

    if (action === "reject-distribution") {
      const result = await rejectDistributionDatabase(
        body.cnic,
        body.date,
        user.name,
        typeof body.reason === "string" ? body.reason : "",
      );
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      await audit(
        user,
        "distribution.reject",
        body.cnic,
        typeof body.reason === "string" ? body.reason : "",
      );
      return Response.json({ ...result });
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
