"use client";

import { useState } from "react";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type DeskData,
  type Family,
  type FamilyInput,
  type RationDesk,
  type Status,
} from "../lib/ration-desk";

const STORAGE_KEY = "ration-desk-families";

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
