"use client";

import { useEffect, useState } from "react";
import {
  AREAS,
  ITEMS,
  maskCnic,
  type DeskData,
  type Family,
  type FamilyInput,
  type Item,
  type MonthlyReport,
  type Status,
} from "../lib/ration-desk";
import { authClient } from "../lib/auth/client";
import type { Role } from "../lib/auth/roles";
import SiteHeader from "../components/SiteHeader";
import SectionCard from "../components/SectionCard";
import MessageBanner from "../components/MessageBanner";
import FormField from "../components/FormField";
import Button from "../components/Button";
import FamilyTable from "../components/FamilyTable";
import StockGrid from "../components/StockGrid";
import ReportPanel from "../components/ReportPanel";
import EmptyState from "../components/EmptyState";

const STORAGE_KEY = "ration-desk-families";
const EMPTY_STOCK: Record<Item, number> = {
  flour: 0,
  rice: 0,
  sugar: 0,
  oil: 0,
  daal: 0,
};

type SectionMessage = {
  text: string;
  kind: "success" | "error";
} | null;

type FamilyFieldName =
  | "name"
  | "cnic"
  | "phone"
  | "area"
  | "members"
  | "income";

function readSavedDesk(): DeskData | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return undefined;
  }

  try {
    return JSON.parse(saved) as DeskData;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return undefined;
  }
}

function statusLabel(status: Status): string {
  if (status === "eligible") {
    return "Eligible";
  }
  if (status === "review") {
    return "Supervisor review";
  }
  return "Not eligible";
}

type DeskProps = {
  user: { name: string; email: string };
  role: Role;
};

export default function Desk({ user, role }: DeskProps) {
  const [families, setFamilies] = useState<Family[]>([]);
  const [stock, setStock] = useState<Record<Item, number>>({ ...EMPTY_STOCK });
  const [notice, setNotice] = useState<SectionMessage>(null);
  const [familiesMessage, setFamiliesMessage] = useState<SectionMessage>(null);
  const [stockMessage, setStockMessage] = useState<SectionMessage>(null);
  const [distributionMessage, setDistributionMessage] =
    useState<SectionMessage>(null);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [cnic, setCnic] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [members, setMembers] = useState("");
  const [income, setIncome] = useState("");
  const [stockItem, setStockItem] = useState<Item | "">("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [distributionCnic, setDistributionCnic] = useState("");
  const [distributionDate, setDistributionDate] = useState("");
  const [reportMonth, setReportMonth] = useState("");
  const [monthlyReport, setMonthlyReport] =
    useState<MonthlyReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDesk() {
      try {
        const response = await fetch("/api/ration-desk", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!active) {
          return;
        }
        if (!result.ok) {
          setNotice({ text: result.error, kind: "error" });
          return;
        }

        const saved = readSavedDesk();
        const data = result.data as {
          families?: Family[];
          stock?: Record<Item, number>;
          distributions?: unknown[];
        };
        const databaseIsEmpty =
          (!data.families || data.families.length === 0) &&
          (!data.distributions || data.distributions.length === 0);

        if (saved && databaseIsEmpty) {
          const migrationResponse = await fetch("/api/ration-desk", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "import", data: saved }),
          });
          const migrationResult = await migrationResponse.json();
          if (migrationResult.ok) {
            window.localStorage.removeItem(STORAGE_KEY);
            setFamilies(
              (migrationResult.data as { families?: Family[] }).families ?? [],
            );
            setStock(
              (migrationResult.data as { stock?: Record<Item, number> })
                .stock ?? { ...EMPTY_STOCK },
            );
            return;
          }
        }

        setFamilies(data.families ?? []);
        setStock(data.stock ?? { ...EMPTY_STOCK });
      } catch (error) {
        if (active) {
          setNotice({
            text:
              error instanceof Error
                ? error.message
                : "Could not connect to the database.",
            kind: "error",
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDesk();
    return () => {
      active = false;
    };
  }, []);

  function applyData(data: DeskData) {
    const state = data as {
      families?: Family[];
      stock?: Record<Item, number>;
    };
    setFamilies(state.families ?? []);
    setStock(state.stock ?? { ...EMPTY_STOCK });
  }

  async function handleSignOut() {
    if (busy) return;
    setBusy(true);
    try {
      await authClient.signOut();
      window.location.href = "/auth/sign-in";
    } catch {
      setBusy(false);
      setNotice({ text: "Could not sign out. Try again.", kind: "error" });
    }
  }

  function handleAddStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const emptyFields = new Set<string>();
    if (stockItem === "") emptyFields.add("stock-item");
    if (stockQuantity.trim() === "") emptyFields.add("stock-quantity");

    if (emptyFields.size > 0) {
      setInvalidFields(emptyFields);
      setStockMessage({
        text: "Select a stock item and enter a quantity.",
        kind: "error",
      });
      return;
    }

    setInvalidFields(new Set());
    const quantity = Number(stockQuantity);
    setBusy(true);
    void (async () => {
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "stock",
            item: stockItem,
            quantity,
          }),
        });
        const result = await response.json();
        if (!result.ok) {
          setStockMessage({ text: result.error, kind: "error" });
          return;
        }

        applyData(result.data);
        setStockMessage({
          text: `${stockItem} stock updated successfully.`,
          kind: "success",
        });
        setStockItem("");
        setStockQuantity("");
      } catch (error) {
        setStockMessage({
          text:
            error instanceof Error ? error.message : "Could not update stock.",
          kind: "error",
        });
      } finally {
        setBusy(false);
      }
    })();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const emptyFields = new Set<FamilyFieldName>();
    if (name.trim() === "") emptyFields.add("name");
    if (cnic.trim() === "") emptyFields.add("cnic");
    if (phone.trim() === "") emptyFields.add("phone");
    if (area === "") emptyFields.add("area");
    if (members.trim() === "") emptyFields.add("members");
    if (income.trim() === "") emptyFields.add("income");

    if (emptyFields.size > 0) {
      setInvalidFields(emptyFields);
      setFamiliesMessage({
        text: "Fill in every field before registering.",
        kind: "error",
      });
      return;
    }

    setInvalidFields(new Set());

    const input: FamilyInput = {
      name,
      cnic,
      phone,
      area,
      members: Number(members),
      income: Number(income),
    };

    setBusy(true);
    void (async () => {
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "family", input }),
        });
        const result = await response.json();
        if (!result.ok) {
          setFamiliesMessage({ text: result.error, kind: "error" });
          return;
        }

        applyData(result.data);
        setFamiliesMessage({
          text: `Family registered successfully. Status: ${statusLabel(result.status)}.`,
          kind: "success",
        });
        setName("");
        setCnic("");
        setPhone("");
        setArea("");
        setMembers("");
        setIncome("");
      } catch (error) {
        setFamiliesMessage({
          text:
            error instanceof Error
              ? error.message
              : "Could not register the family.",
          kind: "error",
        });
      } finally {
        setBusy(false);
      }
    })();
  }

  function handleDistribute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const emptyFields = new Set<string>();
    if (distributionCnic.trim() === "") emptyFields.add("distribution-cnic");
    if (distributionDate.trim() === "") emptyFields.add("distribution-date");

    if (emptyFields.size > 0) {
      setInvalidFields(emptyFields);
      setDistributionMessage({
        text: "Enter the CNIC and choose a distribution date.",
        kind: "error",
      });
      return;
    }

    setInvalidFields(new Set());
    setBusy(true);
    void (async () => {
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "distribute",
            cnic: distributionCnic,
            date: distributionDate,
          }),
        });
        const result = await response.json();
        if (!result.ok) {
          setDistributionMessage({ text: result.error, kind: "error" });
          return;
        }

        applyData(result.data);
        setDistributionMessage({
          text: `Distribution successful. Slip: ${result.slip}. CNIC: ${maskCnic(distributionCnic)}.`,
          kind: "success",
        });
        setDistributionCnic("");
        setDistributionDate("");
      } catch (error) {
        setDistributionMessage({
          text:
            error instanceof Error
              ? error.message
              : "Could not complete distribution.",
          kind: "error",
        });
      } finally {
        setBusy(false);
      }
    })();
  }

  function handleApprove(familyCnic: string) {
    if (busy) return;
    setBusy(true);
    void (async () => {
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "approve", cnic: familyCnic }),
        });
        const result = await response.json();
        if (!result.ok) {
          setFamiliesMessage({ text: result.error, kind: "error" });
          return;
        }

        applyData(result.data);
        setFamiliesMessage({
          text: `Family approved by ${result.approvedBy}.`,
          kind: "success",
        });
      } catch (error) {
        setFamiliesMessage({
          text:
            error instanceof Error
              ? error.message
              : "Could not approve the family.",
          kind: "error",
        });
      } finally {
        setBusy(false);
      }
    })();
  }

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

  const familyError = (field: FamilyFieldName): string | undefined =>
    invalidFields.has(field) ? "This field is required." : undefined;

  const familyInvalid = (field: FamilyFieldName): "true" | undefined =>
    invalidFields.has(field) ? "true" : undefined;

  const describedBy = (
    id: string,
    hasHint: boolean,
    hasError: boolean,
  ): string | undefined => {
    const parts = [
      hasHint ? `${id}-hint` : "",
      hasError ? `${id}-error` : "",
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" ") : undefined;
  };

  return (
    <>
      <SiteHeader />
      <main id="main">
        <h1>Ration Desk</h1>
        <p className="card__subtitle">
          Register families, track stock, distribute rations, and produce
          monthly reports.
        </p>

        <div className="session-bar">
          <p>
            Signed in as <strong>{user.name}</strong> (
            {role === "supervisor" ? "Supervisor" : "Volunteer"})
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void handleSignOut()}
          >
            Sign out
          </Button>
        </div>

        {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

        {loading && (
          <p role="status" aria-live="polite" className="card__subtitle">
            Loading desk data...
          </p>
        )}

        <SectionCard
          id="families"
          title="Families"
          subtitle="Register a household once. CNIC must be unique."
        >
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <FormField
                id="family-name"
                label="Head of family"
                error={familyError("name")}
              >
                <input
                  id="family-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={familyInvalid("name")}
                  aria-describedby={describedBy(
                    "family-name",
                    false,
                    Boolean(familyError("name")),
                  )}
                  required
                />
              </FormField>

              <FormField
                id="family-cnic"
                label="CNIC"
                hint="Format: 42101-1234567-1"
                error={familyError("cnic")}
              >
                <input
                  id="family-cnic"
                  type="text"
                  value={cnic}
                  onChange={(event) => setCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  aria-invalid={familyInvalid("cnic")}
                  aria-describedby={describedBy(
                    "family-cnic",
                    true,
                    Boolean(familyError("cnic")),
                  )}
                  required
                />
              </FormField>

              <FormField
                id="family-phone"
                label="Phone"
                error={familyError("phone")}
              >
                <input
                  id="family-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="03001234567"
                  aria-invalid={familyInvalid("phone")}
                  aria-describedby={describedBy(
                    "family-phone",
                    false,
                    Boolean(familyError("phone")),
                  )}
                  required
                />
              </FormField>

              <FormField
                id="family-area"
                label="Area"
                error={familyError("area")}
              >
                <select
                  id="family-area"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  aria-invalid={familyInvalid("area")}
                  aria-describedby={describedBy(
                    "family-area",
                    false,
                    Boolean(familyError("area")),
                  )}
                  required
                >
                  <option value="">Select an area</option>
                  {AREAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="family-members"
                label="Family members"
                hint="1 to 20"
                error={familyError("members")}
              >
                <input
                  id="family-members"
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  value={members}
                  onChange={(event) => setMembers(event.target.value)}
                  aria-invalid={familyInvalid("members")}
                  aria-describedby={describedBy(
                    "family-members",
                    true,
                    Boolean(familyError("members")),
                  )}
                  required
                />
              </FormField>

              <FormField
                id="family-income"
                label="Monthly household income (Rs)"
                error={familyError("income")}
              >
                <input
                  id="family-income"
                  type="number"
                  min="0"
                  step="1"
                  value={income}
                  onChange={(event) => setIncome(event.target.value)}
                  aria-invalid={familyInvalid("income")}
                  aria-describedby={describedBy(
                    "family-income",
                    false,
                    Boolean(familyError("income")),
                  )}
                  required
                />
              </FormField>
            </div>

            <Button type="submit" disabled={busy}>
              Register family
            </Button>
          </form>

          {familiesMessage && (
            <MessageBanner
              text={familiesMessage.text}
              kind={familiesMessage.kind}
            />
          )}

          {families.length > 0 ? (
            <FamilyTable
              families={families}
              busy={busy}
              onApprove={role === "supervisor" ? handleApprove : undefined}
            />
          ) : (
            <EmptyState
              title="No families registered yet"
              message="Fill the form above and select Register family to add the first household."
            />
          )}
        </SectionCard>

        <SectionCard
          id="stock"
          title="Stock"
          subtitle="Add arriving quantities. Stock never goes below zero."
        >
          <form onSubmit={handleAddStock} noValidate>
            <div className="form-grid">
              <FormField
                id="stock-item"
                label="Stock item"
                error={
                  invalidFields.has("stock-item")
                    ? "Select a stock item."
                    : undefined
                }
              >
                <select
                  id="stock-item"
                  value={stockItem}
                  onChange={(event) =>
                    setStockItem(event.target.value as Item | "")
                  }
                  aria-invalid={
                    invalidFields.has("stock-item") ? "true" : undefined
                  }
                  aria-describedby={describedBy(
                    "stock-item",
                    false,
                    invalidFields.has("stock-item"),
                  )}
                  required
                >
                  <option value="">Select an item</option>
                  {ITEMS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="stock-quantity"
                label="Quantity"
                error={
                  invalidFields.has("stock-quantity")
                    ? "Enter a quantity."
                    : undefined
                }
              >
                <input
                  id="stock-quantity"
                  type="number"
                  min="1"
                  step="1"
                  value={stockQuantity}
                  onChange={(event) => setStockQuantity(event.target.value)}
                  aria-invalid={
                    invalidFields.has("stock-quantity") ? "true" : undefined
                  }
                  aria-describedby={describedBy(
                    "stock-quantity",
                    false,
                    invalidFields.has("stock-quantity"),
                  )}
                  required
                />
              </FormField>
            </div>
            <Button type="submit" disabled={busy}>
              Add stock
            </Button>
          </form>

          {stockMessage && (
            <MessageBanner text={stockMessage.text} kind={stockMessage.kind} />
          )}

          <StockGrid stock={stock} />
        </SectionCard>

        <SectionCard
          id="distribution"
          title="Distribution Day"
          subtitle="Give one monthly package per eligible family."
        >
          <form onSubmit={handleDistribute} noValidate>
            <div className="form-grid">
              <FormField
                id="distribution-cnic"
                label="CNIC"
                hint="Format: 42101-1234567-1"
                error={
                  invalidFields.has("distribution-cnic")
                    ? "Enter the family CNIC."
                    : undefined
                }
              >
                <input
                  id="distribution-cnic"
                  type="text"
                  value={distributionCnic}
                  onChange={(event) => setDistributionCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  aria-invalid={
                    invalidFields.has("distribution-cnic") ? "true" : undefined
                  }
                  aria-describedby={describedBy(
                    "distribution-cnic",
                    true,
                    invalidFields.has("distribution-cnic"),
                  )}
                  required
                />
              </FormField>

              <FormField
                id="distribution-date"
                label="Distribution date"
                error={
                  invalidFields.has("distribution-date")
                    ? "Choose a distribution date."
                    : undefined
                }
              >
                <input
                  id="distribution-date"
                  type="date"
                  value={distributionDate}
                  onChange={(event) => setDistributionDate(event.target.value)}
                  aria-invalid={
                    invalidFields.has("distribution-date") ? "true" : undefined
                  }
                  aria-describedby={describedBy(
                    "distribution-date",
                    false,
                    invalidFields.has("distribution-date"),
                  )}
                  required
                />
              </FormField>
            </div>
            <Button type="submit" disabled={busy}>
              Give ration
            </Button>
          </form>

          {distributionMessage && (
            <MessageBanner
              text={distributionMessage.text}
              kind={distributionMessage.kind}
            />
          )}
        </SectionCard>

        <SectionCard
          id="reports"
          title="Monthly Reports"
          subtitle="Summarise one month of distribution activity."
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
      <footer className="site-footer">
        Ration Desk &mdash; test data only. No real personal records are
        stored.
      </footer>
    </>
  );
}
