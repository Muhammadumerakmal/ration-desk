import { maskCnic, type Family } from "../lib/ration-desk";
import StatusBadge from "./StatusBadge";
import Button from "./Button";

type FamilyTableProps = {
  families: Family[];
  busy?: boolean;
  onApprove?: (cnic: string) => void;
};

export default function FamilyTable({
  families,
  busy = false,
  onApprove,
}: FamilyTableProps) {
  const showActions = typeof onApprove === "function";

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
            {showActions && <th scope="col">Actions</th>}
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
                {family.approvedBy && (
                  <span className="table-note">
                    Approved by {family.approvedBy}
                  </span>
                )}
              </td>
              {showActions && (
                <td>
                  {family.status === "review" && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="approve-button"
                      disabled={busy}
                      onClick={() => onApprove(family.cnic)}
                    >
                      Approve
                    </Button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
