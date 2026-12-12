import { describe, expect, it } from "vitest";
import {
  canApprove,
  getRole,
  parseSupervisorEmails,
} from "../lib/auth/roles";
import { createRationDesk, type FamilyInput } from "../lib/ration-desk";

function reviewFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Review Family",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Korangi",
    members: 4,
    income: 32001, // above 8000 per person, so status is "review"
    ...overrides,
  };
}

describe("Login supervisor list", () => {
  it("splits a comma separated list into clean emails", () => {
    expect(parseSupervisorEmails("a@x.com, b@y.com")).toEqual([
      "a@x.com",
      "b@y.com",
    ]);
  });

  it("drops empty entries and spaces", () => {
    expect(parseSupervisorEmails("  a@x.com ,, , b@y.com  ")).toEqual([
      "a@x.com",
      "b@y.com",
    ]);
  });

  it("lowercases emails and removes duplicates", () => {
    expect(parseSupervisorEmails("Boss@X.com, boss@x.com")).toEqual([
      "boss@x.com",
    ]);
  });

  it("returns an empty list when the variable is missing or empty", () => {
    expect(parseSupervisorEmails(undefined)).toEqual([]);
    expect(parseSupervisorEmails("")).toEqual([]);
    expect(parseSupervisorEmails(" , , ")).toEqual([]);
  });
});

describe("Login role check", () => {
  const supervisors = parseSupervisorEmails(
    "supervisor.test@example.com, boss@example.com",
  );

  it("lets a listed supervisor approve", () => {
    expect(canApprove("supervisor.test@example.com", supervisors)).toBe(true);
  });

  it("matches the supervisor email case-insensitively", () => {
    expect(canApprove("SUPERVISOR.TEST@EXAMPLE.COM", supervisors)).toBe(true);
  });

  it("refuses a volunteer who is not on the list", () => {
    expect(canApprove("volunteer.test@example.com", supervisors)).toBe(false);
  });

  it("refuses an empty or missing email", () => {
    expect(canApprove("", supervisors)).toBe(false);
    expect(canApprove("   ", supervisors)).toBe(false);
    expect(canApprove(undefined, supervisors)).toBe(false);
    expect(canApprove(null, supervisors)).toBe(false);
  });

  it("refuses everyone when no supervisors are configured", () => {
    expect(canApprove("supervisor.test@example.com", [])).toBe(false);
    expect(getRole("supervisor.test@example.com", [])).toBe("volunteer");
  });

  it("reports the role as supervisor or volunteer", () => {
    expect(getRole("boss@example.com", supervisors)).toBe("supervisor");
    expect(getRole("volunteer.test@example.com", supervisors)).toBe(
      "volunteer",
    );
  });
});

describe("Login family approval rules", () => {
  it("approves a review family and keeps the supervisor's name", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily());

    const result = desk.approveFamily("42101-1234567-1", "Test Supervisor");

    expect(result).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")).toMatchObject({
      status: "eligible",
      approvedBy: "Test Supervisor",
    });
  });

  it("refuses a family that is already eligible", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily({ income: 32000 }));
    const before = desk.getData();

    const result = desk.approveFamily("42101-1234567-1", "Test Supervisor");

    expect(result.ok).toBe(false);
    expect(desk.getFamily("42101-1234567-1")?.approvedBy).toBeUndefined();
    expect(desk.getData()).toEqual(before);
  });

  it("refuses a family that is not eligible", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily({ income: 36001, members: 3 }));

    const result = desk.approveFamily("42101-1234567-1", "Test Supervisor");

    expect(result).toEqual({
      ok: false,
      error: "Only families waiting for supervisor review can be approved.",
    });
    expect(desk.getFamily("42101-1234567-1")?.status).toBe("not_eligible");
  });

  it("refuses an unknown CNIC", () => {
    const desk = createRationDesk();

    const result = desk.approveFamily("42101-1234567-1", "Test Supervisor");

    expect(result).toEqual({ ok: false, error: "This CNIC is not registered." });
  });

  it("refuses a CNIC that is not in the right format", () => {
    const desk = createRationDesk();

    const result = desk.approveFamily("12345", "Test Supervisor");

    expect(result.ok).toBe(false);
  });

  it("refuses an empty approver name and changes nothing", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily());
    const before = desk.getData();

    expect(desk.approveFamily("42101-1234567-1", "").ok).toBe(false);
    expect(desk.approveFamily("42101-1234567-1", "   ").ok).toBe(false);
    expect(desk.approveFamily("42101-1234567-1", undefined as never).ok).toBe(
      false,
    );
    expect(desk.getData()).toEqual(before);
    expect(desk.getFamily("42101-1234567-1")?.status).toBe("review");
  });

  it("keeps the first approver when approval is attempted twice", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily());

    const first = desk.approveFamily("42101-1234567-1", "First Supervisor");
    const second = desk.approveFamily("42101-1234567-1", "Second Supervisor");

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(desk.getFamily("42101-1234567-1")?.approvedBy).toBe(
      "First Supervisor",
    );
  });

  it("keeps the approver through a save and load round trip", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily());
    desk.approveFamily("42101-1234567-1", "Test Supervisor");

    const reloaded = createRationDesk(desk.getData());

    expect(reloaded.getFamily("42101-1234567-1")).toMatchObject({
      status: "eligible",
      approvedBy: "Test Supervisor",
    });
  });

  it("leaves other families untouched when one is approved", () => {
    const desk = createRationDesk();
    desk.registerFamily(reviewFamily());
    desk.registerFamily(
      reviewFamily({ cnic: "12345-7654321-2", name: "Second Family" }),
    );

    desk.approveFamily("42101-1234567-1", "Test Supervisor");

    expect(desk.getFamily("12345-7654321-2")).toMatchObject({
      status: "review",
    });
    expect(desk.getFamily("12345-7654321-2")?.approvedBy).toBeUndefined();
  });
});
