import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth/server";
import DeskShell from "../../components/desk/DeskShell";

export const dynamic = "force-dynamic";

export default async function DeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const outcome = await getSessionUser();

  if (!outcome.ok) {
    if (outcome.status === 401) {
      redirect("/auth/sign-in");
    }
    return (
      <main id="main">
        <h1>Account deactivated</h1>
        <p>{outcome.error}</p>
        <p>
          <a href="/auth/sign-in">Back to sign in</a>
        </p>
      </main>
    );
  }

  const { user } = outcome;
  return (
    <DeskShell user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </DeskShell>
  );
}
