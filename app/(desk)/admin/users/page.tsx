import { redirect } from "next/navigation";
import { getSessionUser } from "../../../../lib/auth/server";
import { can } from "../../../../lib/auth/roles";
import UsersView from "../../../../components/desk/UsersView";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const outcome = await getSessionUser();
  if (!outcome.ok) {
    redirect(outcome.status === 401 ? "/auth/sign-in" : "/");
  }
  if (!can(outcome.user.role, "user.manage")) {
    redirect("/");
  }
  return <UsersView />;
}
