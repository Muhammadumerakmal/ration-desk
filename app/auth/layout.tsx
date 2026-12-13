import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <Link href="/" className="auth-panel__brand">
          Ration <span>Desk</span>
        </Link>
        <p className="auth-panel__tagline">
          Monthly ration distribution for a welfare desk.
        </p>
        <ul className="auth-panel__points">
          <li>Register families once, refuse duplicates automatically.</li>
          <li>Prepare, approve and print a slip for every package.</li>
          <li>Roles keep volunteers, supervisors and admins in lane.</li>
        </ul>
        <p className="auth-panel__note">Test data only.</p>
      </div>
      <div className="auth-form">{children}</div>
    </div>
  );
}
