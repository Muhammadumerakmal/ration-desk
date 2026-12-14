import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth/server";
import DeskShell from "../../components/desk/DeskShell";

export const dynamic = "force-dynamic";

export default async function DeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let outcome: Awaited<ReturnType<typeof getSessionUser>>;
  try {
    outcome = await getSessionUser();
  } catch {
    return (
      <main id="main">
        <h1>Desk data is unreachable</h1>
        <p className="message message--error" role="alert">
          The desk could not reach its data service. This is usually
          temporary — try again in a moment.
        </p>
        <p>
          <a href="/desk">Try again</a>
          {" · "}
          <a href="/auth/sign-in">Back to sign in</a>
        </p>
      </main>
    );
  }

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
