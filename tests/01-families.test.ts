import { describe, expect, it } from "vitest";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type FamilyInput,
} from "../lib/ration-desk";

function validFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Test Family",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Lyari",
    members: 4,
    income: 24000,
    ...overrides,
  };
}

describe("Families masking", () => {
  it("masks a valid CNIC", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });

  it("masks the middle digits of another made-up CNIC", () => {
    expect(maskCnic("12345-7654321-2")).toBe("12345-*******-2");
  });
});

describe("Families registration", () => {
  it("creates an eligible family when income per person is 8000", () => {
    const desk = createRationDesk();
    const result = desk.registerFamily(validFamily({ income: 32000, members: 4 }));

    expect(result).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")).toMatchObject({
      name: "Test Family",
      cnic: "42101-1234567-1",
      status: "eligible",
    });
  });

  it("creates a review family when income per person is above 8000", () => {
    const desk = createRationDesk();
    const result = desk.registerFamily(validFamily({ income: 32001, members: 4 }));

    expect(result).toEqual({ ok: true, status: "review" });
  });

  it("creates a review family at 12000 income per person", () => {
    const desk = createRationDesk();
    const result = desk.registerFamily(validFamily({ income: 36000, members: 3 }));

    expect(result).toEqual({ ok: true, status: "review" });
  });

  it("creates a not-eligible family above 12000 income per person", () => {
    const desk = createRationDesk();
    const result = desk.registerFamily(validFamily({ income: 36001, members: 3 }));

    expect(result).toEqual({ ok: true, status: "not_eligible" });
  });

  it("registers separate families with separate CNICs", () => {
    const desk = createRationDesk();

    const first = desk.registerFamily(validFamily());
    const second = desk.registerFamily(validFamily({
      cnic: "12345-7654321-2",
      name: "Other Test Family",
    }));

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
  });

  it("rejects a duplicate CNIC without changing the existing family", () => {
    const desk = createRationDesk();

    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = desk.getData();

    const result = desk.registerFamily(validFamily({
      name: "Replacement Family",
      income: 1000,
    }));

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
    expect(desk.getFamily("42101-1234567-1")).toMatchObject({
      name: "Test Family",
      income: 24000,
      status: "eligible",
    });
  });

  it("restores registered families from saved desk data", () => {
    const firstDesk = createRationDesk();
    expect(firstDesk.registerFamily(validFamily()).ok).toBe(true);

    const restoredDesk = createRationDesk(firstDesk.getData());

    expect(restoredDesk.getFamily("42101-1234567-1")).toMatchObject({
      name: "Test Family",
      cnic: "42101-1234567-1",
      status: "eligible",
    });
  });

  it("keeps separate desk instances independent", () => {
    const firstDesk = createRationDesk();
    const secondDesk = createRationDesk();

    expect(firstDesk.registerFamily(validFamily()).ok).toBe(true);
    expect(secondDesk.getFamily("42101-1234567-1")).toBeUndefined();
  });
});

describe("Families required name validation", () => {
  it.each([undefined, "", "   ", null])(
    "rejects a missing or blank name: %p",
    (name) => {
      const desk = createRationDesk();
      const result = desk.registerFamily(validFamily({
        name: name as unknown as string,
      }));

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.length).toBeGreaterThan(0);
      }
    },
  );

  it("accepts a non-blank head-of-family name", () => {
    const desk = createRationDesk();
    const result = desk.registerFamily(validFamily({ name: "Test Head" }));

    expect(result).toEqual({ ok: true, status: "eligible" });
  });
});

describe("Families CNIC validation", () => {
  it("accepts the required CNIC format", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
  });

  it.each([
    "4210112345671",
    "42101-123456-1",
    "42101-12345678-1",
    "4210-1234567-1",
    "42101-1234567",
    "42101-1234567-A",
  ])("rejects malformed CNIC %p", (cnic) => {
    const desk = createRationDesk();
    const before = desk.getData();
    const result = desk.registerFamily(validFamily({ cnic }));

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });
});

describe("Families phone validation", () => {
  it("accepts an 11-digit phone beginning with 03", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
  });

  it.each([
    "0300123456",
    "030012345678",
    "02001234567",
    "0300ABC4567",
  ])("rejects invalid phone %p", (phone) => {
    const desk = createRationDesk();
    const before = desk.getData();
    const result = desk.registerFamily(validFamily({ phone }));

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });
});

describe("Families area validation", () => {
  it("accepts every approved area", () => {
    for (const area of AREAS) {
      const desk = createRationDesk();
      const result = desk.registerFamily(validFamily({ area }));

      expect(result.ok).toBe(true);
    }
  });

  it("rejects an unapproved area", () => {
    const desk = createRationDesk();
    const before = desk.getData();
    const result = desk.registerFamily(validFamily({ area: "Clifton" }));

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });
});

describe("Families member-count validation", () => {
  it("accepts 1 member", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily({ members: 1 })).ok).toBe(true);
  });

  it("accepts 20 members", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily({ members: 20 })).ok).toBe(true);
  });

  it.each([0, 21, -1, 2.5, Number.NaN])(
    "rejects invalid member count %p",
    (members) => {
      const desk = createRationDesk();
      const before = desk.getData();
      const result = desk.registerFamily(validFamily({ members }));

      expect(result.ok).toBe(false);
      expect(desk.getData()).toEqual(before);
    },
  );
});

describe("Families monthly-income validation", () => {
  it("accepts a whole-number monthly income", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily({ income: 24000 })).ok).toBe(true);
  });

  it("accepts zero as a whole number of rupees", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily({ income: 0 })).ok).toBe(true);
  });

  it.each([-1, 24000.5, Number.NaN])(
    "rejects invalid monthly income %p",
    (income) => {
      const desk = createRationDesk();
      const before = desk.getData();
      const result = desk.registerFamily(validFamily({ income }));

      expect(result.ok).toBe(false);
      expect(desk.getData()).toEqual(before);
    },
  );
});

describe("Families atomic failure handling", () => {
  it("returns a clear error and saves nothing for invalid input", () => {
    const desk = createRationDesk();
    const before = desk.getData();
    const result = desk.registerFamily(validFamily({
      phone: "123",
    }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.length).toBeGreaterThan(0);
    }
    expect(desk.getData()).toEqual(before);
  });

  it("does not change saved families after an invalid registration", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = desk.getData();

    const result = desk.registerFamily(validFamily({
      cnic: "12345-7654321-2",
      members: 21,
    }));

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });
});
