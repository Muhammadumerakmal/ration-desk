"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "../../lib/auth/client";
import { can, type Role } from "../../lib/auth/roles";
import { DeskProvider, type DeskUser } from "./DeskContext";

const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  supervisor: "Supervisor",
  volunteer: "Volunteer",
};

type NavItem = {
  href: string;
  label: string;
  allowed: (role: Role) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/desk", label: "Overview", allowed: () => true },
  { href: "/desk/families", label: "Families", allowed: () => true },
  { href: "/desk/stock", label: "Stock", allowed: () => true },
  { href: "/desk/distribute", label: "Distributions", allowed: () => true },
  {
    href: "/desk/report",
    label: "Reports",
    allowed: (role) => can(role, "report.view"),
  },
  {
    href: "/desk/admin/users",
    label: "Users",
    allowed: (role) => can(role, "user.manage"),
  },
  {
    href: "/desk/admin/audit",
    label: "Audit log",
    allowed: (role) => can(role, "audit.view"),
  },
];

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export default function DeskShell({
  user,
  children,
}: {
  user: DeskUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      await authClient.signOut();
      window.location.href = "/auth/sign-in";
    } catch {
      setSigningOut(false);
      setSignOutError("Could not sign out. Try again.");
    }
  }

  const navItems = NAV_ITEMS.filter((item) => item.allowed(user.role));

  return (
    <DeskProvider user={user}>
      <div className="desk-shell">
        <aside className="desk-sidebar">
          <div className="desk-brand">
            Ration <span>Desk</span>
          </div>

          <nav className="desk-nav" aria-label="Desk sections">
            <ul>
              {navItems.map((item) => {
                const active =
                  item.href === "/desk"
                    ? pathname === "/desk"
                    : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={
                        active
                          ? "desk-nav__link desk-nav__link--active"
                          : "desk-nav__link"
                      }
                      aria-current={active ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="desk-user">
            <p className="desk-user__name">{user.name}</p>
            <p className="desk-user__email">{user.email}</p>
            <span className="role-badge">{roleLabel(user.role)}</span>
            <button
              type="button"
              className="btn btn--secondary desk-user__signout"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
            {signOutError && (
              <p className="desk-user__error" role="alert">
                {signOutError}
              </p>
            )}
          </div>
        </aside>

        <div className="desk-main">{children}</div>
      </div>
    </DeskProvider>
  );
}
