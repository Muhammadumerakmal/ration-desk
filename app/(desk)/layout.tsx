import { redirect } from "next/navigation";
import { loadSessionUser } from "../../lib/auth/server";
import DeskShell from "../../components/desk/DeskShell";
import DeskUnavailable from "../../components/desk/DeskUnavailable";

export const dynamic = "force-dynamic";

export default async function DeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await loadSessionUser();

  if (session.kind === "unavailable") {
    return <DeskUnavailable />;
  }

  if (session.kind === "signed-out") {
    redirect("/auth/sign-in");
  }

  if (session.kind === "deactivated") {
    return (
      <main id="main">
        <h1>Account deactivated</h1>
        <p>{session.error}</p>
        <p>
          <a href="/auth/sign-in">Back to sign in</a>
        </p>
      </main>
    );
  }

  const { user } = session;
  return (
    <DeskShell user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </DeskShell>
  );
}
