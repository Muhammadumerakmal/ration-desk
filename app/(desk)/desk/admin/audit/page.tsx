import { redirect } from "next/navigation";
import { loadSessionUser } from "../../../../../lib/auth/server";
import { can } from "../../../../../lib/auth/roles";
import AuditView from "../../../../../components/desk/AuditView";
import DeskUnavailable from "../../../../../components/desk/DeskUnavailable";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const session = await loadSessionUser();

  if (session.kind === "unavailable") {
    return <DeskUnavailable />;
  }
  if (session.kind !== "ok") {
    redirect(session.kind === "signed-out" ? "/auth/sign-in" : "/desk");
  }
  if (!can(session.user.role, "audit.view")) {
    redirect("/desk");
  }
  return <AuditView />;
}
