"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ITEMS, maskCnic, type DistributionRecord } from "../../lib/ration-desk";
import { can } from "../../lib/auth/roles";
import { useDesk } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import StockGrid from "../StockGrid";
import EmptyState from "../EmptyState";

function currentMonth(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  const names = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const idx = Number(m) - 1;
  return `${names[idx] ?? m} ${y}`;
}

function isPending(record: DistributionRecord): boolean {
  return record.status === "prepared";
}

export default function OverviewView() {
  const { user, families, stock, distributions, loading, notice, busy } =
    useDesk();

  const canReview = can(user.role, "distribution.approve");

  const stats = useMemo(() => {
    const eligible = families.filter(
      (family) => family.status === "eligible",
    ).length;
    const review = families.filter(
      (family) => family.status === "review",
    ).length;
    const pending = distributions.filter(isPending).length;
    const month = currentMonth();
    const servedThisMonth = distributions.filter(
      (record) =>
        record.status === "approved" && record.date.startsWith(month),
    ).length;
    const stockTotal = ITEMS.reduce((sum, item) => sum + stock[item], 0);
    return { eligible, review, pending, servedThisMonth, stockTotal, month };
  }, [families, stock, distributions]);

  const pendingQueue = distributions.filter(isPending);

  return (
    <main id="main">
      <div className="dash-header">
        <div>
          <h1>Overview</h1>
          <p className="card__subtitle">
            Welcome back, {user.name}. Here is the desk at a glance.
          </p>
        </div>
        <span className="dash-period">
          {monthLabel(stats.month)}
          <span className="dash-period__chevron" aria-hidden="true">
            &#9662;
          </span>
        </span>
      </div>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      {loading && (
        <p role="status" aria-live="polite" className="card__subtitle">
          Loading desk data...
        </p>
      )}

      <div className="pill-metrics" aria-label="Key totals">
        <div className="pill-metric">
          <span className="pill-metric__icon pill-metric__icon--blue" aria-hidden="true">
            👨‍👩‍👧‍👦
          </span>
          <span className="pill-metric__body">
            <span className="pill-metric__value">{families.length}</span>
            <span className="pill-metric__label">Families</span>
          </span>
        </div>
        <div className="pill-metric">
          <span className="pill-metric__icon pill-metric__icon--green" aria-hidden="true">
            ✅
          </span>
          <span className="pill-metric__body">
            <span className="pill-metric__value">{stats.eligible}</span>
            <span className="pill-metric__label">Eligible</span>
          </span>
        </div>
        <div className="pill-metric">
          <span className="pill-metric__icon pill-metric__icon--amber" aria-hidden="true">
            📦
          </span>
          <span className="pill-metric__body">
            <span className="pill-metric__value">{stats.pending}</span>
            <span className="pill-metric__label">Prepared</span>
          </span>
        </div>
        <div className="pill-metric">
          <span className="pill-metric__icon pill-metric__icon--green" aria-hidden="true">
            🏠
          </span>
          <span className="pill-metric__body">
            <span className="pill-metric__value">{stats.servedThisMonth}</span>
            <span className="pill-metric__label">Served</span>
            <span className="pill-metric__status">This month</span>
          </span>
        </div>
      </div>

      <div className="dash-header">
        <h2>Dashboard</h2>
      </div>

      <ul className="stat-grid" aria-label="Desk totals">
        <li className="stat-card">
          <span className="stat-card__icon stat-card__icon--blue" aria-hidden="true">
            👨‍👩‍👧‍👦
          </span>
          <span className="stat-card__value">{families.length}</span>
          <span className="stat-card__label">Families registered</span>
        </li>
        <li className="stat-card">
          <span className="stat-card__icon stat-card__icon--green" aria-hidden="true">
            ✅
          </span>
          <span className="stat-card__value">{stats.eligible}</span>
          <span className="stat-card__label">Eligible households</span>
        </li>
        <li className="stat-card">
          <span className="stat-card__icon stat-card__icon--amber" aria-hidden="true">
            🔍
          </span>
          <span className="stat-card__value">{stats.review}</span>
          <span className="stat-card__label">Waiting for review</span>
        </li>
        <li className="stat-card stat-card--highlight">
          <span className="stat-card__icon stat-card__icon--amber" aria-hidden="true">
            📦
          </span>
          <span className="stat-card__value">{stats.pending}</span>
          <span className="stat-card__label">Prepared packages</span>
        </li>
        <li className="stat-card">
          <span className="stat-card__icon stat-card__icon--green" aria-hidden="true">
            🏠
          </span>
          <span className="stat-card__value">{stats.servedThisMonth}</span>
          <span className="stat-card__label">Served this month</span>
        </li>
        <li className="stat-card">
          <span className="stat-card__icon stat-card__icon--blue" aria-hidden="true">
            📊
          </span>
          <span className="stat-card__value">
            {stats.stockTotal}
            <span className="stat-card__unit">units</span>
          </span>
          <span className="stat-card__label">Units in stock</span>
        </li>
      </ul>

      <SectionCard
        id="overview-pending"
        title="Prepared packages"
        subtitle="Packages waiting for a supervisor to approve or reject them."
      >
        {pendingQueue.length === 0 ? (
          <EmptyState
            title="Nothing waiting"
            message="No prepared distributions need review right now."
          />
        ) : (
          <ul className="queue-list">
            {pendingQueue.map((record) => (
              <li key={`${record.cnic}-${record.date}`} className="queue-item">
                <div className="queue-item__info">
                  <strong>{maskCnic(record.cnic)}</strong>
                  <span className="queue-item__meta">
                    {record.date} &middot; slip {record.slip}
                    {record.preparedBy
                      ? ` \u00b7 prepared by ${record.preparedBy}`
                      : ""}
                  </span>
                </div>
                <span className="badge badge--review">Prepared</span>
                <span className="queue-item__action">
                  {canReview ? (
                    <Link href="/desk/distribute">Review</Link>
                  ) : (
                    <span className="queue-item__hint">Awaiting supervisor</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {!canReview && (
          <p className="card__subtitle">
            Supervisors approve or reject prepared packages on the
            Distributions screen.
          </p>
        )}
      </SectionCard>

      <SectionCard
        id="overview-stock"
        title="Stock levels"
        subtitle="Everything currently on the shelf."
      >
        <StockGrid stock={stock} />
        <p className="card__subtitle">
          <Link href="/desk/stock">Open the stock screen</Link> to add arriving
          quantities.
        </p>
        {busy && (
          <p role="status" aria-live="polite" className="card__subtitle">
            Working...
          </p>
        )}
      </SectionCard>
    </main>
  );
}
