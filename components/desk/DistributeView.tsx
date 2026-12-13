"use client";

import { useState } from "react";
import { maskCnic, type DistributionRecord } from "../../lib/ration-desk";
import { can } from "../../lib/auth/roles";
import { useDesk, type DeskNotice } from "./DeskContext";
import SlipDialog, { type SlipView } from "./SlipDialog";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import FormField from "../FormField";
import Button from "../Button";
import EmptyState from "../EmptyState";

const STATUS_BADGES: Record<
  DistributionRecord["status"],
  { label: string; className: string }
> = {
  prepared: { label: "Prepared", className: "badge--review" },
  approved: { label: "Approved", className: "badge--eligible" },
  rejected: { label: "Rejected", className: "badge--not-eligible" },
};

function DistributionBadge({ status }: { status: DistributionRecord["status"] }) {
  const badge = STATUS_BADGES[status];
  return <span className={`badge ${badge.className}`}>{badge.label}</span>;
}

export default function DistributeView() {
  const { user, families, distributions, busy, notice, setNotice, post } =
    useDesk();

  const canPrepare = can(user.role, "distribution.prepare");
  const canReview = can(user.role, "distribution.approve");
  const canDirect = can(user.role, "distribution.direct");

  const [prepareMessage, setPrepareMessage] = useState<DeskNotice>(null);
  const [directMessage, setDirectMessage] = useState<DeskNotice>(null);
  const [prepareCnic, setPrepareCnic] = useState("");
  const [prepareDate, setPrepareDate] = useState("");
  const [directCnic, setDirectCnic] = useState("");
  const [directDate, setDirectDate] = useState("");
  const [rejectingKey, setRejectingKey] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [slipView, setSlipView] = useState<SlipView | null>(null);

  const pending = distributions.filter(
    (record) => record.status === "prepared",
  );
  const history = distributions
    .filter((record) => record.status !== "prepared")
    .slice()
    .reverse();

  const eligibleFamilies = families.filter(
    (family) => family.status === "eligible",
  );

  function handlePrepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (prepareCnic.trim() === "" || prepareDate.trim() === "") {
      setPrepareMessage({
        text: "Enter the CNIC and choose a date.",
        kind: "error",
      });
      return;
    }

    void (async () => {
      const result = await post({
        action: "prepare",
        cnic: prepareCnic.trim(),
        date: prepareDate,
      });
      if (!result.ok) {
        setPrepareMessage({
          text: result.error ?? "Could not prepare the package.",
          kind: "error",
        });
        return;
      }
      setPrepareMessage({
        text: `Package prepared. Slip: ${String(result.slip)}. A supervisor must approve it.`,
        kind: "success",
      });
      setSlipView({
        slip: String(result.slip),
        cnic: prepareCnic.trim(),
        date: prepareDate,
        package: result.package as SlipView["package"],
        status: "prepared",
        preparedBy: user.name,
      });
      setPrepareCnic("");
      setPrepareDate("");
    })();
  }

  function handleDirect(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (directCnic.trim() === "" || directDate.trim() === "") {
      setDirectMessage({
        text: "Enter the CNIC and choose a distribution date.",
        kind: "error",
      });
      return;
    }

    void (async () => {
      const result = await post({
        action: "distribute",
        cnic: directCnic.trim(),
        date: directDate,
      });
      if (!result.ok) {
        setDirectMessage({
          text: result.error ?? "Could not complete distribution.",
          kind: "error",
        });
        return;
      }
      setDirectMessage({
        text: `Distribution successful. Slip: ${String(result.slip)}. CNIC: ${maskCnic(directCnic.trim())}.`,
        kind: "success",
      });
      setSlipView({
        slip: String(result.slip),
        cnic: directCnic.trim(),
        date: directDate,
        package: result.package as SlipView["package"],
        status: "approved",
        reviewedBy: user.name,
      });
      setDirectCnic("");
      setDirectDate("");
    })();
  }

  function handleApprove(record: DistributionRecord) {
    if (busy) return;
    void (async () => {
      const result = await post({
        action: "approve-distribution",
        cnic: record.cnic,
        date: record.date,
      });
      if (!result.ok) {
        setNotice({
          text: result.error ?? "Could not approve the distribution.",
          kind: "error",
        });
        return;
      }
      setNotice({
        text: `Approved. Slip ${String(result.slip)} is now issued.`,
        kind: "success",
      });
      setSlipView({
        slip: String(result.slip),
        cnic: record.cnic,
        date: record.date,
        package: result.package as SlipView["package"],
        status: "approved",
        preparedBy: record.preparedBy,
        reviewedBy: user.name,
      });
    })();
  }

  function handleReject(record: DistributionRecord) {
    if (busy) return;
    if (rejectReason.trim() === "") {
      setNotice({
        text: "Enter a reason before rejecting.",
        kind: "error",
      });
      return;
    }
    void (async () => {
      const result = await post({
        action: "reject-distribution",
        cnic: record.cnic,
        date: record.date,
        reason: rejectReason.trim(),
      });
      if (!result.ok) {
        setNotice({
          text: result.error ?? "Could not reject the distribution.",
          kind: "error",
        });
        return;
      }
      setNotice({
        text: "Distribution rejected. The family can prepare again this month.",
        kind: "success",
      });
      setRejectingKey(null);
      setRejectReason("");
    })();
  }

  return (
    <main id="main">
      <h1>Distributions</h1>
      <p className="card__subtitle">
        One monthly package per eligible family: prepare, then approve.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      <SectionCard
        id="distribution-queue"
        title="Waiting for review"
        subtitle={
          canReview
            ? "Approve to release stock, or reject with a reason."
            : "Prepared packages wait here for a supervisor."
        }
      >
        {pending.length === 0 ? (
          <EmptyState
            title="Queue is empty"
            message="Prepared packages will appear here for review."
          />
        ) : (
          <ul className="queue-list">
            {pending.map((record) => {
              const key = `${record.cnic}-${record.date}`;
              const rejecting = rejectingKey === key;
              return (
                <li key={key} className="queue-item">
                  <div className="queue-item__info">
                    <strong>{maskCnic(record.cnic)}</strong>
                    <span className="queue-item__meta">
                      {record.date} &middot; slip {record.slip}
                      {record.preparedBy
                        ? ` \u00b7 prepared by ${record.preparedBy}`
                        : ""}
                    </span>
                    <span className="queue-item__meta">
                      {Object.entries(record.package)
                        .map(([item, qty]) => `${item} ${qty}`)
                        .join(", ")}
                    </span>
                  </div>
                  <DistributionBadge status={record.status} />
                  {canReview && (
                    <div className="queue-item__actions">
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApprove(record)}
                      >
                        Approve
                      </Button>
                      {rejecting ? (
                        <span className="reject-reason">
                          <FormField
                            id={`reject-reason-${key}`}
                            label="Reason"
                            hint="Required"
                          >
                            <input
                              id={`reject-reason-${key}`}
                              type="text"
                              value={rejectReason}
                              onChange={(event) =>
                                setRejectReason(event.target.value)
                              }
                              required
                            />
                          </FormField>
                          <span className="reject-reason__buttons">
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => handleReject(record)}
                            >
                              Confirm reject
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => {
                                setRejectingKey(null);
                                setRejectReason("");
                              }}
                            >
                              Cancel
                            </Button>
                          </span>
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() => {
                            setRejectingKey(key);
                            setRejectReason("");
                          }}
                        >
                          Reject
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      {canPrepare && (
        <SectionCard
          id="distribution-prepare"
          title="Prepare a package"
          subtitle="Check the family, then reserve this month's package."
        >
          <form onSubmit={handlePrepare} noValidate>
            <div className="form-grid">
              <FormField
                id="prepare-cnic"
                label="Family CNIC"
                hint="Format: 42101-1234567-1"
              >
                <input
                  id="prepare-cnic"
                  type="text"
                  value={prepareCnic}
                  onChange={(event) => setPrepareCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  required
                />
              </FormField>
              <FormField id="prepare-date" label="Distribution date">
                <input
                  id="prepare-date"
                  type="date"
                  value={prepareDate}
                  onChange={(event) => setPrepareDate(event.target.value)}
                  required
                />
              </FormField>
            </div>
            <Button type="submit" disabled={busy}>
              Prepare package
            </Button>
          </form>
          {prepareMessage && (
            <MessageBanner
              text={prepareMessage.text}
              kind={prepareMessage.kind}
            />
          )}
          {eligibleFamilies.length > 0 && (
            <p className="card__subtitle">
              Eligible households: {eligibleFamilies.length}. CNICs stay masked
              in lists.
            </p>
          )}
        </SectionCard>
      )}

      {canDirect && (
        <SectionCard
          id="distribution-direct"
          title="Immediate hand-out"
          subtitle="Skip the queue for a same-day approved distribution."
        >
          <form onSubmit={handleDirect} noValidate>
            <div className="form-grid">
              <FormField
                id="direct-cnic"
                label="Family CNIC"
                hint="Format: 42101-1234567-1"
              >
                <input
                  id="direct-cnic"
                  type="text"
                  value={directCnic}
                  onChange={(event) => setDirectCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  required
                />
              </FormField>
              <FormField id="direct-date" label="Distribution date">
                <input
                  id="direct-date"
                  type="date"
                  value={directDate}
                  onChange={(event) => setDirectDate(event.target.value)}
                  required
                />
              </FormField>
            </div>
            <Button type="submit" disabled={busy}>
              Give ration now
            </Button>
          </form>
          {directMessage && (
            <MessageBanner
              text={directMessage.text}
              kind={directMessage.kind}
            />
          )}
        </SectionCard>
      )}

      <SectionCard
        id="distribution-history"
        title="Recent distributions"
        subtitle="Approved and rejected records, newest last."
      >
        {history.length === 0 ? (
          <EmptyState
            title="No distributions yet"
            message="Approved and rejected packages will be listed here."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption>Recent distributions ({history.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">CNIC</th>
                  <th scope="col">Slip</th>
                  <th scope="col">Status</th>
                  <th scope="col">Reviewed by</th>
                  <th scope="col">Reason</th>
                  <th scope="col">
                    <span className="visually-hidden">Slip</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((record) => (
                  <tr key={`${record.cnic}-${record.date}-${record.slip}`}>
                    <td>{record.date}</td>
                    <td>{maskCnic(record.cnic)}</td>
                    <td>{record.slip}</td>
                    <td>
                      <DistributionBadge status={record.status} />
                    </td>
                    <td>{record.reviewedBy ?? "\u2014"}</td>
                    <td>{record.rejectReason ?? "\u2014"}</td>
                    <td>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          setSlipView({
                            slip: record.slip,
                            cnic: record.cnic,
                            date: record.date,
                            package: record.package,
                            status: record.status,
                            preparedBy: record.preparedBy,
                            reviewedBy: record.reviewedBy,
                          })
                        }
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SlipDialog
        slip={slipView}
        families={families}
        onClose={() => setSlipView(null)}
      />
    </main>
  );
}
