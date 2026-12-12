import { AREAS, ITEMS, type MonthlyReport } from "../lib/ration-desk";
import Button from "./Button";

const STOCK_UNITS: Record<(typeof ITEMS)[number], string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

type ReportPanelProps = {
  report: MonthlyReport;
  onDownload: () => void;
};

export default function ReportPanel({ report, onDownload }: ReportPanelProps) {
  return (
    <div className="report-panel" aria-live="polite">
      <div className="report-panel__stat">
        <span className="report-panel__stat-value">{report.familiesServed}</span>
        <span className="report-panel__stat-label">Families served</span>
      </div>

      <h3>Families by area</h3>
      <div className="table-wrap">
        <table className="table">
          <caption>Families served per area</caption>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col" className="numeric">
                Families
              </th>
            </tr>
          </thead>
          <tbody>
            {AREAS.map((area) => (
              <tr key={area}>
                <th scope="row">{area}</th>
                <td className="numeric">{report.byArea[area]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Stock used</h3>
      <div className="table-wrap">
        <table className="table">
          <caption>Stock distributed this month</caption>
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
                <th scope="row">{item}</th>
                <td className="numeric">
                  {report.stockUsed[item]} {STOCK_UNITS[item]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Eligible families not served</h3>
      {report.notServed.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <caption>Eligible families missing this distribution</caption>
            <thead>
              <tr>
                <th scope="col">Masked CNIC</th>
              </tr>
            </thead>
            <tbody>
              {report.notServed.map((cnic) => (
                <tr key={cnic}>
                  <td>{cnic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="card__subtitle">
          No eligible families are missing this month&apos;s distribution.
        </p>
      )}

      <div className="btn-row">
        <Button type="button" variant="secondary" onClick={onDownload}>
          Download CSV
        </Button>
      </div>
    </div>
  );
}
