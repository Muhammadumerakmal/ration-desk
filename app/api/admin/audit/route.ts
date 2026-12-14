import { requirePermission } from "../../../../lib/auth/server";
import { listAuditDatabase } from "../../../../lib/database";
import { serviceUnavailable } from "../../../../lib/http";

export const dynamic = "force-dynamic";

/** The audit log, newest first (admin only). */
export async function GET() {
  const gate = await requirePermission("audit.view");
  if (!gate.ok) {
    return gate.response;
  }
  try {
    const entries = await listAuditDatabase();
    return Response.json({ ok: true, entries });
  } catch (error) {
    return serviceUnavailable(error);
  }
}
