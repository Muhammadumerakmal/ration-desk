import { maskCnic, type Family } from "../lib/ration-desk";
import StatusBadge from "./StatusBadge";

type FamilyTableProps = {
  families: Family[];
  renderActions?: (family: Family) => React.ReactNode;
};

export default function FamilyTable({
  families,
  renderActions,
}: FamilyTableProps) {
  const showApprovedBy = families.some((family) => family.approvedBy);

  return (
    <div className="table-wrap">
      <table className="table">
        <caption>Registered families ({families.length})</caption>
        <thead>
          <tr>
            <th scope="col">Head of family</th>
            <th scope="col">CNIC</th>
            <th scope="col">Area</th>
            <th scope="col" className="numeric">
              Members
            </th>
            <th scope="col">Status</th>
            {showApprovedBy && <th scope="col">Approved by</th>}
            {renderActions && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {families.map((family) => (
            <tr key={family.cnic}>
              <td>{family.name}</td>
              <td>{maskCnic(family.cnic)}</td>
              <td>{family.area}</td>
              <td className="numeric">{family.members}</td>
              <td>
                <StatusBadge status={family.status} />
              </td>
              {showApprovedBy && (
                <td>{family.approvedBy ?? "—"}</td>
              )}
              {renderActions && <td>{renderActions(family)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
