"use client";

import { useState } from "react";
import {
  AREAS,
  ITEMS,
  type MonthlyReport,
} from "../../lib/ration-desk";
import { can } from "../../lib/auth/roles";
import { useDesk } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import FormField from "../FormField";
import Button from "../Button";
import ReportPanel from "../ReportPanel";

export default function ReportView() {
  const { user, notice } = useDesk();
  const canView = can(user.role, "report.view");

  const [reportMonth, setReportMonth] = useState("");
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(
    null,
  );
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  function handleGenerateReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(reportMonth)) {
      setMonthlyReport(null);
      setReportError("Select a valid month in YYYY-MM format.");
      return;
    }

    setReportError("");
    setReportLoading(true);
    void (async () => {
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "report", month: reportMonth }),
        });
        const result = await response.json();
        if (!result.ok) {
          setMonthlyReport(null);
          setReportError(result.error);
          return;
        }
        setMonthlyReport(result.report);
      } catch (error) {
        setMonthlyReport(null);
        setReportError(
          error instanceof Error
            ? error.message
            : "Could not generate the report.",
        );
      } finally {
        setReportLoading(false);
      }
    })();
  }

  function handleDownloadReport() {
    if (!monthlyReport) {
      return;
    }

    const rows = [
      ["Section", "Area or item", "Value"],
      ["Families served", "", String(monthlyReport.familiesServed)],
      ...AREAS.map((areaName) => [
        "Area",
        areaName,
        String(monthlyReport.byArea[areaName]),
      ]),
      ...ITEMS.map((item) => [
        "Stock used",
        item,
        String(monthlyReport.stockUsed[item]),
      ]),
      ...monthlyReport.notServed.map((maskedCnic) => [
        "Eligible not served",
        maskedCnic,
        "1",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "monthly-report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (!canView) {
    return (
      <main id="main">
        <h1>Monthly Reports</h1>
        <MessageBanner
          text="Your role does not allow monthly reports. Ask a supervisor or administrator."
          kind="error"
        />
      </main>
    );
  }

  return (
    <main id="main">
      <h1>Monthly Reports</h1>
      <p className="card__subtitle">
        Summarise one month of distribution activity.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      <SectionCard
        id="reports"
        title="Generate a report"
        subtitle="Families served, stock used, and eligible households not served."
      >
        <form onSubmit={handleGenerateReport} noValidate>
          <div className="form-grid">
            <FormField id="report-month" label="Report month">
              <input
                id="report-month"
                type="month"
                value={reportMonth}
                onChange={(event) => setReportMonth(event.target.value)}
                required
              />
            </FormField>
          </div>
          <Button type="submit" disabled={reportLoading}>
            {reportLoading ? "Generating..." : "Generate report"}
          </Button>
        </form>

        {reportError && <MessageBanner text={reportError} kind="error" />}

        {reportLoading && (
          <p role="status" aria-live="polite" className="card__subtitle">
            Loading report...
          </p>
        )}

        {monthlyReport && (
          <ReportPanel
            report={monthlyReport}
            onDownload={handleDownloadReport}
          />
        )}
      </SectionCard>
    </main>
  );
}
