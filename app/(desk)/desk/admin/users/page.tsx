import { redirect } from "next/navigation";
import { loadSessionUser } from "../../../../../lib/auth/server";
import { can } from "../../../../../lib/auth/roles";
import UsersView from "../../../../../components/desk/UsersView";
import DeskUnavailable from "../../../../../components/desk/DeskUnavailable";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await loadSessionUser();

  if (session.kind === "unavailable") {
    return <DeskUnavailable />;
  }
  if (session.kind !== "ok") {
    redirect(session.kind === "signed-out" ? "/auth/sign-in" : "/desk");
  }
  if (!can(session.user.role, "user.manage")) {
    redirect("/desk");
  }
  return <UsersView />;
}
