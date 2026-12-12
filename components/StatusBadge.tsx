import type { Status } from "../lib/ration-desk";

const BADGES: Record<Status, { label: string; className: string }> = {
  eligible: { label: "Eligible", className: "badge--eligible" },
  review: { label: "Supervisor review", className: "badge--review" },
  not_eligible: { label: "Not eligible", className: "badge--not-eligible" },
};

export default function StatusBadge({ status }: { status: Status }) {
  const badge = BADGES[status];

  return <span className={`badge ${badge.className}`}>{badge.label}</span>;
}
