"use client";

import { useState } from "react";
import {
  AREAS,
  type FamilyInput,
  type Status,
} from "../../lib/ration-desk";
import { can } from "../../lib/auth/roles";
import { useDesk, type DeskNotice } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import FormField from "../FormField";
import Button from "../Button";
import FamilyTable from "../FamilyTable";
import EmptyState from "../EmptyState";

type FamilyFieldName =
  | "name"
  | "cnic"
  | "phone"
  | "area"
  | "members"
  | "income";

function statusLabel(status: Status): string {
  if (status === "eligible") {
    return "Eligible";
  }
  if (status === "review") {
    return "Supervisor review";
  }
  return "Not eligible";
}

export default function FamiliesView() {
  const { user, families, busy, notice, setNotice, post } = useDesk();
  const [formMessage, setFormMessage] = useState<DeskNotice>(null);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [cnic, setCnic] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [members, setMembers] = useState("");
  const [income, setIncome] = useState("");

  const canApprove = can(user.role, "family.approve");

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
      setFormMessage({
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

    void (async () => {
      const result = await post({ action: "family", input });
      if (!result.ok) {
        setFormMessage({ text: result.error ?? "Could not register the family.", kind: "error" });
        return;
      }
      setFormMessage({
        text: `Family registered successfully. Status: ${statusLabel(result.status as Status)}.`,
        kind: "success",
      });
      setName("");
      setCnic("");
      setPhone("");
      setArea("");
      setMembers("");
      setIncome("");
    })();
  }

  function handleApprove(familyCnic: string) {
    if (busy) return;
    void (async () => {
      const result = await post({ action: "approve", cnic: familyCnic });
      if (!result.ok) {
        setNotice({ text: result.error ?? "Could not approve the family.", kind: "error" });
        return;
      }
      setNotice({
        text: `Family approved by ${String(result.approvedBy)}.`,
        kind: "success",
      });
    })();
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
    <main id="main">
      <h1>Families</h1>
      <p className="card__subtitle">
        Register a household once. CNIC must be unique.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      <SectionCard
        id="families"
        title="Register a family"
        subtitle="Every field is required. The status is decided by the rules."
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

        {formMessage && (
          <MessageBanner text={formMessage.text} kind={formMessage.kind} />
        )}
      </SectionCard>

      <SectionCard
        id="family-list"
        title="Registered families"
        subtitle={
          canApprove
            ? "Approve households that need supervisor review."
            : "Households registered at this desk."
        }
      >
        {families.length > 0 ? (
          <FamilyTable
            families={families}
            busy={busy}
            onApprove={canApprove ? handleApprove : undefined}
          />
        ) : (
          <EmptyState
            title="No families registered yet"
            message="Fill the form above and select Register family to add the first household."
          />
        )}
      </SectionCard>
    </main>
  );
}
