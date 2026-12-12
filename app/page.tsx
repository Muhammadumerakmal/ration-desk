"use client";

import { useEffect, useState } from "react";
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
  const [desk, setDesk] = useState<RationDesk>(() =>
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
          setMessage(result.error);
          setMessageType("error");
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
            setDesk(createRationDesk(migrationResult.data));
            setFamilies(
              (migrationResult.data as { families?: Family[] }).families ?? [],
            );
            setStock(
              (migrationResult.data as { stock?: Record<Item, number> }).stock ??
                { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
            );
            return;
          }
        }

        setDesk(createRationDesk(result.data));
        setFamilies(data.families ?? []);
        setStock(
          data.stock ??
            { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
        );
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not connect to the database.",
          );
          setMessageType("error");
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

  function refreshStock(currentDesk: RationDesk) {
    setStock(currentDesk.getStock());
  }

  function handleAddStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (stockItem === "") {
      setMessage("Select a stock item.");
      setMessageType("error");
      return;
    }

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
          setMessage(result.error);
          setMessageType("error");
          return;
        }

        setDesk(createRationDesk(result.data));
        refreshStock(createRationDesk(result.data));
        setMessage(`${stockItem} stock updated successfully.`);
        setMessageType("success");
        setStockItem("");
        setStockQuantity("");
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not update stock.",
        );
        setMessageType("error");
      } finally {
        setBusy(false);
      }
    })();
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
    if (busy) return;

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
          setMessage(result.error);
          setMessageType("error");
          return;
        }

        setDesk(createRationDesk(result.data));
        refreshFamilies(createRationDesk(result.data));
        setMessage(`Family registered successfully. Status: ${statusLabel(result.status)}.`);
        setMessageType("success");
        setName("");
        setCnic("");
        setPhone("");
        setArea("");
        setMembers("");
        setIncome("");
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not register the family.",
        );
        setMessageType("error");
      } finally {
        setBusy(false);
      }
    })();
  }

  function handleDistribute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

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
          setMessage(result.error);
          setMessageType("error");
          return;
        }

        setDesk(createRationDesk(result.data));
        refreshStock(createRationDesk(result.data));
        refreshFamilies(createRationDesk(result.data));
        setMessage(
          `Distribution successful. Slip: ${result.slip}. CNIC: ${maskCnic(distributionCnic)}.`,
        );
        setMessageType("success");
        setDistributionCnic("");
        setDistributionDate("");
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not complete distribution.",
        );
        setMessageType("error");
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
    <main id="main" className="app">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="app-brand">
          <span className="app-mark" aria-hidden="true">
            RD
          </span>
          <div>
            <h1>Ration Desk</h1>
            <p className="app-tagline">
              Karachi welfare desk — register families, track stock, distribute
              monthly ration.
            </p>
          </div>
        </div>
      </header>

      <nav className="section-nav" aria-label="Page sections">
        <a href="#families">Families</a>
        <a href="#stock">Stock</a>
        <a href="#distribution">Distribution</a>
        <a href="#report">Monthly report</a>
        <a href="#registered">Registered ({families.length})</a>
      </nav>

      {loading && (
        <div className="alert info" role="status" aria-live="polite">
          <span className="spinner spinner-small" aria-hidden="true" />
          <span>Loading desk data…</span>
        </div>
      )}

      {message && (
        <div className={`alert ${messageType}`}>
          <span role="status" aria-live="polite">
            {message}
          </span>
          <button
            type="button"
            className="alert-dismiss"
            onClick={() => setMessage("")}
          >
            Dismiss
          </button>
        </div>
      )}

      <section
        id="families"
        className="card"
        aria-labelledby="families-heading"
      >
        <div className="card-head">
          <h2 id="families-heading">Register a family</h2>
          <p className="card-desc">
            Add a household once. Duplicate CNICs are refused and nothing is
            saved when validation fails.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label>
              Head of family
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Fatima Begum"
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
              <span className="hint">Format: 42101-1234567-1</span>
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
              <span className="hint">11 digits starting with 03</span>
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

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              {busy ? "Registering…" : "Register family"}
            </button>
          </div>
        </form>
      </section>

      <section id="stock" className="card" aria-labelledby="stock-heading">
        <div className="card-head">
          <h2 id="stock-heading">Stock</h2>
          <p className="card-desc">
            Record supplies as they arrive. Quantities are whole numbers and
            can never fall below zero.
          </p>
        </div>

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
                placeholder="Whole number above 0"
                required
              />
            </label>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              {busy ? "Adding stock…" : "Add stock"}
            </button>
          </div>
        </form>

        <h3 className="subhead">Current stock</h3>
        <ul className="stock-grid" aria-label="Current stock">
          {ITEMS.map((item) => (
            <li key={item} className="stock-card">
              <span className="stock-name">{item}</span>
              <span className="stock-quantity">
                {stock[item]}
                <span className="stock-unit">{STOCK_UNITS[item]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="distribution"
        className="card"
        aria-labelledby="distribution-heading"
      >
        <div className="card-head">
          <h2 id="distribution-heading">Distribution day</h2>
          <p className="card-desc">
            One package per family per month. The family must be eligible and
            stock must cover the full package, or nothing is saved.
          </p>
        </div>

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
              <span className="hint">Must already be registered</span>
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

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              {busy ? "Giving ration…" : "Give ration"}
            </button>
          </div>
        </form>
      </section>

      <section id="report" className="card" aria-labelledby="report-heading">
        <div className="card-head">
          <h2 id="report-heading">Monthly report</h2>
          <p className="card-desc">
            Families served, stock used, and eligible families still waiting
            this month.
          </p>
        </div>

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

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={reportLoading}
            >
              {reportLoading ? "Generating…" : "Generate report"}
            </button>
          </div>
        </form>

        {reportError && (
          <p className="alert error" role="status" aria-live="polite">
            {reportError}
          </p>
        )}

        {reportLoading && (
          <p className="loading-line" role="status" aria-live="polite">
            <span className="spinner spinner-small" aria-hidden="true" />
            Loading report…
          </p>
        )}

        {monthlyReport && (
          <div className="report-output" aria-live="polite">
            <div className="stat-grid">
              <div className="stat">
                <span className="stat-value">
                  {monthlyReport.familiesServed}
                </span>
                <span className="stat-label">Families served</span>
              </div>
              <div className="stat">
                <span className="stat-value">
                  {monthlyReport.notServed.length}
                </span>
                <span className="stat-label">Eligible not served</span>
              </div>
            </div>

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
              <ul className="cnic-chips">
                {monthlyReport.notServed.map((cnic) => (
                  <li key={cnic} className="chip">
                    {cnic}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-note">
                No eligible families are missing this month&apos;s
                distribution.
              </p>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleDownloadReport}
              >
                Download CSV
              </button>
            </div>
          </div>
        )}
      </section>

      <section
        id="registered"
        className="card"
        aria-labelledby="registered-heading"
      >
        <div className="card-head">
          <h2 id="registered-heading">Registered families</h2>
          <p className="card-desc">
            {families.length === 0
              ? "No families on record yet."
              : `${families.length} ${families.length === 1 ? "family" : "families"} on record. CNICs are always masked.`}
          </p>
        </div>

        {families.length === 0 ? (
          <p className="empty-note">
            No families registered yet. Use the form above to add the first
            family.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <caption className="sr-only">Registered families</caption>
              <thead>
                <tr>
                  <th scope="col">Head of family</th>
                  <th scope="col">CNIC</th>
                  <th scope="col">Area</th>
                  <th scope="col">Members</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {families.map((family) => (
                  <tr key={family.cnic}>
                    <td data-label="Head of family">{family.name}</td>
                    <td data-label="CNIC">
                      <span className="mono">{maskCnic(family.cnic)}</span>
                    </td>
                    <td data-label="Area">{family.area}</td>
                    <td data-label="Members">{family.members}</td>
                    <td data-label="Status">
                      <span className={`badge badge-${family.status}`}>
                        {statusLabel(family.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
