import { redirect } from "next/navigation";
import { getSessionUser } from "../../../../../lib/auth/server";
import { can } from "../../../../../lib/auth/roles";
import AuditView from "../../../../../components/desk/AuditView";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const outcome = await getSessionUser();
  if (!outcome.ok) {
    redirect(outcome.status === 401 ? "/auth/sign-in" : "/desk");
  }
  if (!can(outcome.user.role, "audit.view")) {
    redirect("/desk");
  }
  return <AuditView />;
}
