"use client";

import { useCallback, useEffect, useState } from "react";
import type { Role } from "../../lib/auth/roles";
import { useDesk, type DeskNotice } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import FormField from "../FormField";
import Button from "../Button";
import EmptyState from "../EmptyState";

type AppUserRow = {
  email: string;
  name: string;
  role: Role;
  status: "active" | "deactivated";
  createdAt?: string;
};

const ROLES: Role[] = ["admin", "supervisor", "volunteer"];

function roleLabel(role: Role): string {
  if (role === "admin") return "Administrator";
  if (role === "supervisor") return "Supervisor";
  return "Volunteer";
}

export default function UsersView() {
  const { user, busy, notice, setNotice } = useDesk();
  const [users, setUsers] = useState<AppUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formMessage, setFormMessage] = useState<DeskNotice>(null);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<Role>("volunteer");

  const loadUsers = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const result = await response.json();
      if (result.ok) {
        setUsers(result.users as AppUserRow[]);
      } else {
        setNotice({ text: result.error, kind: "error" });
      }
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not load users.",
        kind: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [setNotice]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function callUsersApi(
    method: "POST" | "PATCH",
    payload: Record<string, unknown>,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const response = await fetch("/api/admin/users", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      await loadUsers();
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Request failed.",
      };
    }
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (newName.trim() === "" || newEmail.trim() === "" || newPassword === "") {
      setFormMessage({
        text: "Name, email and password are all required.",
        kind: "error",
      });
      return;
    }

    void (async () => {
      const result = await callUsersApi("POST", {
        action: "create",
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      if (!result.ok) {
        setFormMessage({
          text: result.error ?? "Could not create the user.",
          kind: "error",
        });
        return;
      }
      setFormMessage({
        text: `${newName.trim()} was created as ${roleLabel(newRole)}.`,
        kind: "success",
      });
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("volunteer");
    })();
  }

  function changeRole(target: AppUserRow, role: Role) {
    void (async () => {
      const result = await callUsersApi("PATCH", {
        email: target.email,
        role,
      });
      if (!result.ok) {
        setNotice({
          text: result.error ?? "Could not change the role.",
          kind: "error",
        });
        return;
      }
      setNotice({
        text: `${target.name} is now ${roleLabel(role)}.`,
        kind: "success",
      });
    })();
  }

  function changeStatus(
    target: AppUserRow,
    status: "active" | "deactivated",
  ) {
    void (async () => {
      const result = await callUsersApi("PATCH", {
        email: target.email,
        status,
      });
      if (!result.ok) {
        setNotice({
          text: result.error ?? "Could not change the status.",
          kind: "error",
        });
        return;
      }
      setNotice({
        text:
          status === "active"
            ? `${target.name} was reactivated.`
            : `${target.name} was deactivated.`,
        kind: "success",
      });
    })();
  }

  return (
    <main id="main">
      <h1>Users</h1>
      <p className="card__subtitle">
        Manage who can sign in and what their role allows.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      <SectionCard
        id="user-create"
        title="Add a user"
        subtitle="Creates the sign-in account and saves the role."
      >
        <form onSubmit={handleCreate} noValidate>
          <div className="form-grid">
            <FormField id="user-name" label="Full name">
              <input
                id="user-name"
                type="text"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                required
              />
            </FormField>
            <FormField id="user-email" label="Email">
              <input
                id="user-email"
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                placeholder="volunteer@example.com"
                required
              />
            </FormField>
            <FormField
              id="user-password"
              label="Password"
              hint="At least 8 characters"
            >
              <input
                id="user-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </FormField>
            <FormField id="user-role" label="Role">
              <select
                id="user-role"
                value={newRole}
                onChange={(event) =>
                  setNewRole(event.target.value as Role)
                }
                required
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(role)}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <Button type="submit" disabled={busy}>
            Create user
          </Button>
        </form>
        {formMessage && (
          <MessageBanner text={formMessage.text} kind={formMessage.kind} />
        )}
      </SectionCard>

      <SectionCard
        id="user-list"
        title="All users"
        subtitle="Your own row cannot be changed from here."
      >
        {loading ? (
          <p role="status" aria-live="polite" className="card__subtitle">
            Loading users...
          </p>
        ) : users.length === 0 ? (
          <EmptyState
            title="No users yet"
            message="Create the first account with the form above."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption>Saved users ({users.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((row) => {
                  const isSelf = row.email === user.email;
                  return (
                    <tr key={row.email}>
                      <td>
                        {row.name}
                        {isSelf && (
                          <span className="badge badge--review"> you</span>
                        )}
                      </td>
                      <td>{row.email}</td>
                      <td>
                        <label className="inline-field">
                          <span className="visually-hidden">
                            Role for {row.name}
                          </span>
                          <select
                            value={row.role}
                            disabled={isSelf || busy}
                            onChange={(event) =>
                              changeRole(row, event.target.value as Role)
                            }
                          >
                            {ROLES.map((role) => (
                              <option key={role} value={role}>
                                {roleLabel(role)}
                              </option>
                            ))}
                          </select>
                        </label>
                      </td>
                      <td>
                        {row.status === "active" ? (
                          <span className="badge badge--eligible">Active</span>
                        ) : (
                          <span className="badge badge--not-eligible">
                            Deactivated
                          </span>
                        )}
                      </td>
                      <td>
                        {isSelf ? (
                          <span className="queue-item__hint">
                            Cannot change yourself
                          </span>
                        ) : row.status === "active" ? (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => changeStatus(row, "deactivated")}
                          >
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => changeStatus(row, "active")}
                          >
                            Reactivate
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </main>
  );
}
