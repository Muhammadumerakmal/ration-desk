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
  type Status,
} from "../lib/ration-desk";

const STORAGE_KEY = "ration-desk-families";
const STOCK_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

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

export default function Home() {
  const [desk] = useState<RationDesk>(() =>
    createRationDesk(readSavedDesk()),
  );
  const [families, setFamilies] = useState<Family[]>(() => {
    const saved = readSavedDesk();
    const savedDesk = createRationDesk(saved);
    const data = savedDesk.getData();
    if (
      typeof data === "object" &&
      data !== null &&
      "families" in data &&
      Array.isArray((data as { families?: unknown }).families)
    ) {
      return (data as { families: Family[] }).families;
    }
    return [];
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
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

  function handleAddStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (stockItem === "") {
      setMessage("Select a stock item.");
      setMessageType("error");
      return;
    }

    const quantity = Number(stockQuantity);
    const result = desk.addStock(stockItem, quantity);
    if (!result.ok) {
      setMessage(result.error);
      setMessageType("error");
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshStock(desk);
    setMessage(`${stockItem} stock updated successfully.`);
    setMessageType("success");
    setStockItem("");
    setStockQuantity("");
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const membersNumber = Number(members);
    const incomeNumber = Number(income);
    const input: FamilyInput = {
      name,
      cnic,
      phone,
      area,
      members: membersNumber,
      income: incomeNumber,
    };

    const result = desk.registerFamily(input);
    if (!result.ok) {
      setMessage(result.error);
      setMessageType("error");
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshFamilies(desk);
    setMessage(`Family registered successfully. Status: ${statusLabel(result.status)}.`);
    setMessageType("success");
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
      setMessage(result.error);
      setMessageType("error");
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    refreshStock(desk);
    refreshFamilies(desk);
    setMessage(
      `Distribution successful. Slip: ${result.slip}. CNIC: ${maskCnic(distributionCnic)}.`,
    );
    setMessageType("success");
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
      ...AREAS.map((area) => [
        "Area",
        area,
        String(monthlyReport.byArea[area]),
      ]),
      ...ITEMS.map((item) => [
        "Stock used",
        item,
        String(monthlyReport.stockUsed[item]),
      ]),
      ...monthlyReport.notServed.map((cnic) => [
        "Eligible not served",
        cnic,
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

  return (
    <main>
      <h1>Ration Desk</h1>
      <section aria-labelledby="families-heading">
        <h2 id="families-heading">Families</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label>
              Head of family
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>

            <label>
              CNIC
              <input
                type="text"
                value={cnic}
                onChange={(event) => setCnic(event.target.value)}
                placeholder="42101-*******-1"
                required
              />
            </label>

            <label>
              Phone
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="03001234567"
                required
              />
            </label>

            <label>
              Area
              <select
                value={area}
                onChange={(event) => setArea(event.target.value)}
                required
              >
                <option value="">Select an area</option>
                {AREAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Family members
              <input
                type="number"
                min="1"
                max="20"
                step="1"
                value={members}
                onChange={(event) => setMembers(event.target.value)}
                required
              />
            </label>

            <label>
              Monthly household income (Rs)
              <input
                type="number"
                min="0"
                step="1"
                value={income}
                onChange={(event) => setIncome(event.target.value)}
                required
              />
            </label>
          </div>

          <button type="submit">Register family</button>
        </form>

        {message && (
          <p
            className={messageType === "error" ? "message error" : "message success"}
            role="status"
            aria-live="polite"
          >
            {message}
          </p>
        )}
      </section>

      <section aria-labelledby="stock-heading">
        <h2 id="stock-heading">Stock</h2>
        <form onSubmit={handleAddStock} noValidate>
          <div className="form-grid">
            <label>
              Stock item
              <select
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
            </label>

            <label>
              Quantity
              <input
                type="number"
                min="1"
                step="1"
                value={stockQuantity}
                onChange={(event) => setStockQuantity(event.target.value)}
                required
              />
            </label>
          </div>
          <button type="submit">Add stock</button>
        </form>

        <ul className="stock-list" aria-label="Current stock">
          {ITEMS.map((item) => (
            <li key={item}>
              <strong>{item}</strong>
              <span>
                {stock[item]} {STOCK_UNITS[item]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="distribution-heading">
        <h2 id="distribution-heading">Distribution Day</h2>
        <form onSubmit={handleDistribute} noValidate>
          <div className="form-grid">
            <label>
              CNIC
              <input
                type="text"
                value={distributionCnic}
                onChange={(event) =>
                  setDistributionCnic(event.target.value)
                }
                placeholder="42101-*******-1"
                required
              />
            </label>

            <label>
              Distribution date
              <input
                type="date"
                value={distributionDate}
                onChange={(event) =>
                  setDistributionDate(event.target.value)
                }
                required
              />
            </label>
          </div>
          <button type="submit">Give ration</button>
        </form>
      </section>

      <section aria-labelledby="report-heading">
        <h2 id="report-heading">Monthly Reports</h2>
        <form onSubmit={handleGenerateReport} noValidate>
          <div className="form-grid">
            <label>
              Report month
              <input
                type="month"
                value={reportMonth}
                onChange={(event) => setReportMonth(event.target.value)}
                required
              />
            </label>
          </div>
          <button type="submit">Generate report</button>
        </form>

        {reportError && (
          <p className="message error" role="status" aria-live="polite">
            {reportError}
          </p>
        )}

        {reportLoading && (
          <p role="status" aria-live="polite">
            Loading report...
          </p>
        )}

        {monthlyReport && (
          <div className="report-output" aria-live="polite">
            <h3>Families served</h3>
            <p>{monthlyReport.familiesServed}</p>

            <h3>Families by area</h3>
            <ul className="report-list">
              {AREAS.map((area) => (
                <li key={area}>
                  <strong>{area}</strong>
                  <span>{monthlyReport.byArea[area]}</span>
                </li>
              ))}
            </ul>

            <h3>Stock used</h3>
            <ul className="report-list">
              {ITEMS.map((item) => (
                <li key={item}>
                  <strong>{item}</strong>
                  <span>
                    {monthlyReport.stockUsed[item]} {STOCK_UNITS[item]}
                  </span>
                </li>
              ))}
            </ul>

            <h3>Eligible families not served</h3>
            {monthlyReport.notServed.length > 0 ? (
              <ul>
                {monthlyReport.notServed.map((cnic) => (
                  <li key={cnic}>{cnic}</li>
                ))}
              </ul>
            ) : (
              <p>No eligible families are missing this month's distribution.</p>
            )}

            <button type="button" onClick={handleDownloadReport}>
              Download CSV
            </button>
          </div>
        )}
      </section>

      {families.length > 0 && (
        <section aria-labelledby="registered-heading">
          <h2 id="registered-heading">Registered families</h2>
          <ul className="family-list">
            {families.map((family) => (
              <li key={family.cnic}>
                <strong>{family.name}</strong>
                <span>CNIC: {maskCnic(family.cnic)}</span>
                <span>Area: {family.area}</span>
                <span>Members: {family.members}</span>
                <span>Status: {statusLabel(family.status)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
