"use client";

import { useState } from "react";
import {
  AREAS,
  ITEMS,
  createRationDesk,
  maskCnic,
  type DeskData,
  type Family,
  type FamilyInput,
  type Item,
  type MonthlyReport,
  type RationDesk,
} from "../lib/ration-desk";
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

function readSavedFamilies(): Family[] {
  const saved = readSavedDesk();
  const data = createRationDesk(saved).getData();
  if (
    typeof data === "object" &&
    data !== null &&
    "families" in data &&
    Array.isArray((data as { families?: unknown }).families)
  ) {
    return (data as { families: Family[] }).families;
  }
  return [];
}

export default function Home() {
  const [desk] = useState<RationDesk>(() =>
    createRationDesk(readSavedDesk()),
  );
  const [families, setFamilies] = useState<Family[]>(readSavedFamilies);

  const [familiesMessage, setFamiliesMessage] =
    useState<SectionMessage>(null);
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
  const [stock, setStock] = useState<Record<Item, number>>(() => desk.getStock());
  const [stockItem, setStockItem] = useState<Item | "">("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [distributionCnic, setDistributionCnic] = useState("");
  const [distributionDate, setDistributionDate] = useState("");
  const [reportMonth, setReportMonth] = useState("");
  const [monthlyReport, setMonthlyReport] =
    useState<MonthlyReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  function refreshStock(currentDesk: RationDesk) {
    setStock(currentDesk.getStock());
  }

  function refreshFamilies(currentDesk: RationDesk) {
    const data = currentDesk.getData();
    if (
      typeof data === "object" &&
      data !== null &&
      "families" in data &&
      Array.isArray((data as { families?: unknown }).families)
    ) {
      setFamilies((data as { families: Family[] }).families);
    }
  }

  function handleAddStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (stockItem === "") {
      setStockMessage({ text: "Select a stock item.", kind: "error" });
      return;
    }

    const quantity = Number(stockQuantity);
    const result = desk.addStock(stockItem, quantity);
    if (!result.ok) {
      setStockMessage({ text: result.error, kind: "error" });
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshStock(desk);
    setStockMessage({
      text: `${stockItem} stock updated successfully.`,
      kind: "success",
    });
    setStockItem("");
    setStockQuantity("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

    const result = desk.registerFamily(input);
    if (!result.ok) {
      setFamiliesMessage({ text: result.error, kind: "error" });
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshFamilies(desk);
    setFamiliesMessage({
      text: `Family registered successfully. Status: ${
        result.status === "eligible"
          ? "Eligible"
          : result.status === "review"
            ? "Supervisor review"
            : "Not eligible"
      }.`,
      kind: "success",
    });
    setName("");
    setCnic("");
    setPhone("");
    setArea("");
    setMembers("");
    setIncome("");
  }

  function handleDistribute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = desk.distribute(distributionCnic, distributionDate);
    if (!result.ok) {
      setDistributionMessage({ text: result.error, kind: "error" });
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshStock(desk);
    refreshFamilies(desk);
    setDistributionMessage({
      text: `Distribution successful. Slip: ${result.slip}. CNIC: ${maskCnic(distributionCnic)}.`,
      kind: "success",
    });
    setDistributionCnic("");
    setDistributionDate("");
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
    const report = desk.getMonthlyReport(reportMonth);
    setMonthlyReport(report);
    setReportLoading(false);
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

  const fieldError = (field: FamilyFieldName): string | undefined =>
    invalidFields.has(field) ? "This field is required." : undefined;

  const invalidAttr = (field: FamilyFieldName): "true" | undefined =>
    invalidFields.has(field) ? "true" : undefined;

  return (
    <>
      <SiteHeader />
      <main id="main">
        <h1>Ration Desk</h1>
        <p className="card__subtitle">
          Register families, track stock, distribute rations, and produce
          monthly reports.
        </p>

        <SectionCard
          id="families"
          title="Families"
          subtitle="Register a household once. CNIC must be unique."
        >
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <FormField id="family-name" label="Head of family" error={fieldError("name")}>
                <input
                  id="family-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={invalidAttr("name")}
                  aria-describedby={fieldError("name") ? "family-name-error" : undefined}
                  required
                />
              </FormField>

              <FormField
                id="family-cnic"
                label="CNIC"
                hint="Format: 42101-1234567-1"
                error={fieldError("cnic")}
              >
                <input
                  id="family-cnic"
                  type="text"
                  value={cnic}
                  onChange={(event) => setCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  aria-invalid={invalidAttr("cnic")}
                  aria-describedby={
                    fieldError("cnic")
                      ? "family-cnic-hint family-cnic-error"
                      : "family-cnic-hint"
                  }
                  required
                />
              </FormField>

              <FormField id="family-phone" label="Phone" error={fieldError("phone")}>
                <input
                  id="family-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="03001234567"
                  aria-invalid={invalidAttr("phone")}
                  aria-describedby={fieldError("phone") ? "family-phone-error" : undefined}
                  required
                />
              </FormField>

              <FormField id="family-area" label="Area" error={fieldError("area")}>
                <select
                  id="family-area"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  aria-invalid={invalidAttr("area")}
                  aria-describedby={fieldError("area") ? "family-area-error" : undefined}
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
                error={fieldError("members")}
              >
                <input
                  id="family-members"
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  value={members}
                  onChange={(event) => setMembers(event.target.value)}
                  aria-invalid={invalidAttr("members")}
                  aria-describedby={
                    fieldError("members")
                      ? "family-members-hint family-members-error"
                      : "family-members-hint"
                  }
                  required
                />
              </FormField>

              <FormField
                id="family-income"
                label="Monthly household income (Rs)"
                error={fieldError("income")}
              >
                <input
                  id="family-income"
                  type="number"
                  min="0"
                  step="1"
                  value={income}
                  onChange={(event) => setIncome(event.target.value)}
                  aria-invalid={invalidAttr("income")}
                  aria-describedby={fieldError("income") ? "family-income-error" : undefined}
                  required
                />
              </FormField>
            </div>

            <Button type="submit">Register family</Button>
          </form>

          {familiesMessage && (
            <MessageBanner
              text={familiesMessage.text}
              kind={familiesMessage.kind}
            />
          )}

          {families.length > 0 ? (
            <FamilyTable families={families} />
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
              <FormField id="stock-item" label="Stock item">
                <select
                  id="stock-item"
                  value={stockItem}
                  onChange={(event) =>
                    setStockItem(event.target.value as Item | "")
                  }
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

              <FormField id="stock-quantity" label="Quantity">
                <input
                  id="stock-quantity"
                  type="number"
                  min="1"
                  step="1"
                  value={stockQuantity}
                  onChange={(event) => setStockQuantity(event.target.value)}
                  required
                />
              </FormField>
            </div>
            <Button type="submit">Add stock</Button>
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
              <FormField id="distribution-cnic" label="CNIC" hint="Format: 42101-1234567-1">
                <input
                  id="distribution-cnic"
                  type="text"
                  value={distributionCnic}
                  onChange={(event) => setDistributionCnic(event.target.value)}
                  placeholder="42101-*******-1"
                  aria-describedby="distribution-cnic-hint"
                  required
                />
              </FormField>

              <FormField id="distribution-date" label="Distribution date">
                <input
                  id="distribution-date"
                  type="date"
                  value={distributionDate}
                  onChange={(event) => setDistributionDate(event.target.value)}
                  required
                />
              </FormField>
            </div>
            <Button type="submit">Give ration</Button>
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

          {reportError && (
            <MessageBanner text={reportError} kind="error" />
          )}

          {monthlyReport && (
            <ReportPanel report={monthlyReport} onDownload={handleDownloadReport} />
          )}
        </SectionCard>
      </main>
      <footer className="site-footer">
        Ration Desk — test data only. No real personal records are stored.
      </footer>
    </>
  );
}
