import { redirect } from "next/navigation";
import { getAuth } from "../lib/auth/server";
import { getRole, parseSupervisorEmails } from "../lib/auth/roles";
import Desk from "./desk";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { data: session } = await getAuth().getSession();

  if (!session?.user) {
    redirect("/auth/sign-in");
  }

  const email =
    typeof session.user.email === "string" ? session.user.email : "";
  const name =
    typeof session.user.name === "string" && session.user.name.trim().length > 0
      ? session.user.name.trim()
      : email;

  const role = getRole(
    email,
    parseSupervisorEmails(process.env.SUPERVISOR_EMAILS),
  );

  return <Desk user={{ name, email }} role={role} />;
}
