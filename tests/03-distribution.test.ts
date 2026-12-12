import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "../lib/ration-desk";

function registerFamily(
  desk: ReturnType<typeof createRationDesk>,
  overrides: {
    cnic?: string;
    members?: number;
    income?: number;
  } = {},
) {
  return desk.registerFamily({
    name: "Test Family",
    cnic: overrides.cnic ?? "42101-1234567-1",
    phone: "03001234567",
    area: "Lyari",
    members: overrides.members ?? 4,
    income: overrides.income ?? 24000,
  });
}

function addFullStock(desk: ReturnType<typeof createRationDesk>) {
  expect(desk.addStock("flour", 100).ok).toBe(true);
  expect(desk.addStock("rice", 100).ok).toBe(true);
  expect(desk.addStock("sugar", 100).ok).toBe(true);
  expect(desk.addStock("oil", 100).ok).toBe(true);
  expect(desk.addStock("daal", 100).ok).toBe(true);
}

describe("Distribution CNIC and family validation", () => {
  it("refuses an unregistered CNIC", () => {
    const desk = createRationDesk();
    addFullStock(desk);
    const before = desk.getData();

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("refuses malformed CNIC input", () => {
    const desk = createRationDesk();
    addFullStock(desk);
    const before = desk.getData();

    const result = desk.distribute("4210112345671", "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("refuses missing CNIC input", () => {
    const desk = createRationDesk();
    const before = desk.getData();

    const result = desk.distribute("", "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("refuses review-status families", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 4, income: 32001 });
    addFullStock(desk);
    const before = desk.getData();

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("refuses not-eligible families", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 3, income: 36001 });
    addFullStock(desk);
    const before = desk.getData();

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("allows eligible families", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 4, income: 32000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
  });
});

describe("Distribution monthly duplicate rules", () => {
  it("allows only one distribution in the same month", () => {
    const desk = createRationDesk();
    registerFamily(desk);
    addFullStock(desk);

    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);
    const before = desk.getData();

    const duplicate = desk.distribute("42101-1234567-1", "2026-12-28");

    expect(duplicate.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("allows distribution again in a later month", () => {
    const desk = createRationDesk();
    registerFamily(desk);
    addFullStock(desk);

    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const january = desk.distribute("42101-1234567-1", "2027-01-14");

    expect(january.ok).toBe(true);
  });

  it("treats the YYYY-MM prefix as the distribution month", () => {
    const desk = createRationDesk();
    registerFamily(desk);
    addFullStock(desk);

    expect(desk.distribute("42101-1234567-1", "2026-12-01").ok).toBe(true);
    expect(desk.distribute("42101-1234567-1", "2026-12-31").ok).toBe(false);
  });
});

describe("Distribution package selection", () => {
  it("returns the small package for 1 member", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 1, income: 8000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result).toMatchObject({
      ok: true,
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
  });

  it("returns the small package for 4 members", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 4, income: 32000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result).toMatchObject({
      ok: true,
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
  });

  it("returns the large package for 5 members", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 5, income: 40000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result).toMatchObject({
      ok: true,
      package: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
    });
  });
});

describe("Distribution stock sufficiency", () => {
  it.each([
    ["flour", 9],
    ["rice", 4],
    ["sugar", 1],
    ["oil", 1],
    ["daal", 1],
  ] as const)(
    "refuses a small distribution when %s is insufficient",
    (item, quantity) => {
      const desk = createRationDesk();
      registerFamily(desk);
      addFullStock(desk);
      const stockBefore = desk.getStock();
      const stockReset = {
        ...stockBefore,
        [item]: quantity,
      };

      const saved = desk.getData();
      const deskWithLowStock = createRationDesk({
        ...(saved as object),
        stock: stockReset,
      });
      const before = deskWithLowStock.getData();

      const result = deskWithLowStock.distribute(
        "42101-1234567-1",
        "2026-12-14",
      );

      expect(result.ok).toBe(false);
      expect(deskWithLowStock.getData()).toEqual(before);
    },
  );

  it("refuses without partial distribution if only one item is insufficient", () => {
    const desk = createRationDesk();
    registerFamily(desk);
    addFullStock(desk);
    const beforeStock = desk.getStock();

    const saved = desk.getData();
    const lowRiceDesk = createRationDesk({
      ...(saved as object),
      stock: { ...beforeStock, rice: 4 },
    });
    const before = lowRiceDesk.getData();

    const result = lowRiceDesk.distribute(
      "42101-1234567-1",
      "2026-12-14",
    );

    expect(result.ok).toBe(false);
    expect(lowRiceDesk.getData()).toEqual(before);
    expect(lowRiceDesk.getStock()).toEqual({ ...beforeStock, rice: 4 });
  });

  it("refuses large distribution with insufficient flour", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 5, income: 40000 });
    addFullStock(desk);
    const beforeStock = desk.getStock();

    const saved = desk.getData();
    const lowFlourDesk = createRationDesk({
      ...(saved as object),
      stock: { ...beforeStock, flour: 19 },
    });
    const before = lowFlourDesk.getData();

    const result = lowFlourDesk.distribute(
      "42101-1234567-1",
      "2026-12-14",
    );

    expect(result.ok).toBe(false);
    expect(lowFlourDesk.getData()).toEqual(before);
    expect(lowFlourDesk.getStock()).toEqual({ ...beforeStock, flour: 19 });
  });
});

describe("Distribution stock deductions and slips", () => {
  it("deducts the exact small package after success", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 4, income: 32000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result).toMatchObject({
      ok: true,
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
    expect(desk.getStock()).toEqual({
      flour: 90,
      rice: 95,
      sugar: 98,
      oil: 98,
      daal: 98,
    });
  });

  it("deducts the exact large package after success", () => {
    const desk = createRationDesk();
    registerFamily(desk, { members: 5, income: 40000 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result).toMatchObject({
      ok: true,
      package: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
    });
    expect(desk.getStock()).toEqual({
      flour: 80,
      rice: 90,
      sugar: 96,
      oil: 96,
      daal: 96,
    });
  });

  it("returns a slip on successful distribution", () => {
    const desk = createRationDesk();
    registerFamily(desk);
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(typeof result.slip).toBe("string");
      expect(result.slip.length).toBeGreaterThan(0);
    }
  });

  it("returns no slip on refused distribution", () => {
    const desk = createRationDesk();
    registerFamily(desk, { income: 36001, members: 3 });
    addFullStock(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    expect("slip" in result).toBe(false);
  });
});

describe("Distribution saved-data and privacy", () => {
  it("restores successful distribution stock and Families data", () => {
    const firstDesk = createRationDesk();
    registerFamily(firstDesk);
    addFullStock(firstDesk);

    expect(firstDesk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const restoredDesk = createRationDesk(firstDesk.getData());

    expect(restoredDesk.getFamily("42101-1234567-1")).toMatchObject({
      cnic: "42101-1234567-1",
      members: 4,
      status: "eligible",
    });
    expect(restoredDesk.getStock()).toEqual({
      flour: 90,
      rice: 95,
      sugar: 98,
      oil: 98,
      daal: 98,
    });
  });

  it("detects duplicate monthly distribution after saved-data restoration", () => {
    const firstDesk = createRationDesk();
    registerFamily(firstDesk);
    addFullStock(firstDesk);

    expect(firstDesk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const restoredDesk = createRationDesk(firstDesk.getData());
    const result = restoredDesk.distribute(
      "42101-1234567-1",
      "2026-12-28",
    );

    expect(result.ok).toBe(false);
  });

  it("keeps CNIC display masked", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });
});
