"use client";

import { useEffect, useRef } from "react";
import {
  ITEMS,
  maskCnic,
  type DistributionRecord,
  type Family,
  type Item,
} from "../../lib/ration-desk";
import Button from "../Button";

export type SlipView = {
  slip: string;
  cnic: string;
  date: string;
  package: Record<Item, number>;
  status: DistributionRecord["status"];
  preparedBy?: string;
  reviewedBy?: string;
};

const STATUS_LABELS: Record<
  DistributionRecord["status"],
  { label: string; className: string }
> = {
  prepared: { label: "Prepared", className: "badge--review" },
  approved: { label: "Approved", className: "badge--eligible" },
  rejected: { label: "Rejected", className: "badge--not-eligible" },
};

const UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

export default function SlipDialog({
  slip,
  families,
  onClose,
}: {
  slip: SlipView | null;
  families: Family[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!slip) return;
    dialogRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [slip, onClose]);

  if (!slip) {
    return null;
  }

  const family = families.find((item) => item.cnic === slip.cnic);
  const badge = STATUS_LABELS[slip.status];

  return (
    <div
      className="slip-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="slip-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="slip-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div className="slip-card__head">
          <div>
            <p className="slip-card__brand">Ration Desk</p>
            <h2 id="slip-title">Distribution slip</h2>
          </div>
          <span className={`badge ${badge.className}`}>{badge.label}</span>
        </div>

        <div className="slip-card__number">
          <span className="slip-card__number-label">Slip number</span>
          <strong>{slip.slip}</strong>
        </div>

        <dl className="slip-card__fields">
          <div>
            <dt>Date</dt>
            <dd>{slip.date}</dd>
          </div>
          <div>
            <dt>Family</dt>
            <dd>{family ? family.name : "Registered household"}</dd>
          </div>
          <div>
            <dt>CNIC</dt>
            <dd>{maskCnic(slip.cnic)}</dd>
          </div>
          {slip.preparedBy && (
            <div>
              <dt>Prepared by</dt>
              <dd>{slip.preparedBy}</dd>
            </div>
          )}
          {slip.reviewedBy && (
            <div>
              <dt>Reviewed by</dt>
              <dd>{slip.reviewedBy}</dd>
            </div>
          )}
        </dl>

        <table className="slip-card__table">
          <caption>Package contents</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="numeric">
                Quantity
              </th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((item) => (
              <tr key={item}>
                <td>{item}</td>
                <td className="numeric">
                  {slip.package[item]} {UNITS[item]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="slip-card__signature">
          Signature of receiving volunteer: ______________________
        </p>

        <div className="slip-card__actions no-print">
          <Button type="button" onClick={() => window.print()}>
            Print slip
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
        <p className="slip-card__note no-print">
          Test data only &mdash; no real personal records are stored. CNIC is
          masked.
        </p>
      </div>
    </div>
  );
}
