import { maskCnic, type Family } from "../lib/ration-desk";
import StatusBadge from "./StatusBadge";

export default function FamilyTable({ families }: { families: Family[] }) {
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
