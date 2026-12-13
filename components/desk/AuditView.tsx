"use client";

import { useEffect, useState } from "react";
import { maskCnic } from "../../lib/ration-desk";
import { useDesk } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import EmptyState from "../EmptyState";

type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  detail: string | null;
};

/** Audit targets can be CNICs; never show a full one on screen. */
function safeTarget(target: string): string {
  return /^\d{5}-\d{7}-\d$/.test(target) ? maskCnic(target) : target;
}

export default function AuditView() {
  const { notice, setNotice } = useDesk();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/admin/audit", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!active) return;
        if (!result.ok) {
          setNotice({ text: result.error, kind: "error" });
          return;
        }
        setEntries(result.entries as AuditEntry[]);
      } catch (error) {
        if (active) {
          setNotice({
            text:
              error instanceof Error
                ? error.message
                : "Could not load the audit log.",
            kind: "error",
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [setNotice]);

  return (
    <main id="main">
      <h1>Audit log</h1>
      <p className="card__subtitle">
        Who did what, newest first. Entries cannot be edited or deleted.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      <SectionCard
        id="audit-list"
        title="Recorded actions"
        subtitle="Approvals, distributions, stock changes and user changes."
      >
        {loading ? (
          <p role="status" aria-live="polite" className="card__subtitle">
            Loading audit log...
          </p>
        ) : entries.length === 0 ? (
          <EmptyState
            title="No entries yet"
            message="Actions are recorded here as soon as they happen."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption>Actions ({entries.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Time (UTC)</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Target</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.at}</td>
                    <td>{entry.actor}</td>
                    <td>
                      <code>{entry.action}</code>
                    </td>
                    <td>{safeTarget(entry.target)}</td>
                    <td>{entry.detail ?? "\u2014"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </main>
  );
}
