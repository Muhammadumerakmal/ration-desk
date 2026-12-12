import { describe, expect, it } from "vitest";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type FamilyInput,
  type Item,
} from "../lib/ration-desk";

function familyInput(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Test Family",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Lyari",
    members: 4,
    income: 32000,
    ...overrides,
  };
}

function addStock(desk: ReturnType<typeof createRationDesk>, quantity = 100) {
  expect(desk.addStock("flour", quantity).ok).toBe(true);
  expect(desk.addStock("rice", quantity).ok).toBe(true);
  expect(desk.addStock("sugar", quantity).ok).toBe(true);
  expect(desk.addStock("oil", quantity).ok).toBe(true);
  expect(desk.addStock("daal", quantity).ok).toBe(true);
}

function emptyStockUsed() {
  return {
    flour: 0,
    rice: 0,
    sugar: 0,
    oil: 0,
    daal: 0,
  };
}

function emptyByArea() {
  return {
    "Naya Nazimabad": 0,
    Orangi: 0,
    Korangi: 0,
    Lyari: 0,
    Malir: 0,
  };
}

describe("Monthly report month selection", () => {
  it.each(["", "2026", "2026-1", "2026-13", "December 2026"])(
    "does not generate data for invalid month %p",
    (month) => {
      const desk = createRationDesk();
      const before = desk.getData();

      expect(desk.getMonthlyReport(month)).toEqual({
        familiesServed: 0,
        byArea: emptyByArea(),
        stockUsed: emptyStockUsed(),
        notServed: [],
      });
      expect(desk.getData()).toEqual(before);
    },
  );

  it("uses only the selected YYYY-MM month", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);

    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);
    const december = desk.getMonthlyReport("2026-12");
    const january = desk.getMonthlyReport("2027-01");

    expect(december.familiesServed).toBe(1);
    expect(january.familiesServed).toBe(0);
  });

  it("does not change saved data when generating a report", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);
    const before = desk.getData();

    desk.getMonthlyReport("2026-12");

    expect(desk.getData()).toEqual(before);
  });
});

describe("Monthly families served", () => {
  it("returns 0 families served for an empty month", () => {
    const desk = createRationDesk();

    expect(desk.getMonthlyReport("2026-12")).toEqual({
      familiesServed: 0,
      byArea: emptyByArea(),
      stockUsed: emptyStockUsed(),
      notServed: [],
    });
  });

  it("counts 3 unique served families in the selected month", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
      area: "Lyari",
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
      area: "Korangi",
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-3333333-3",
      area: "Malir",
    })).ok).toBe(true);
    addStock(desk, 100);

    expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);
    expect(desk.distribute("42101-2222222-2", "2026-12-20").ok).toBe(true);
    expect(desk.distribute("42101-3333333-3", "2026-12-28").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(3);
  });

  it("does not count distributions from another month", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2027-01-14").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(0);
  });

  it("counts a family only once in a month", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(1);
  });
});

describe("Monthly families by area", () => {
  it("returns every approved area including zero counts", () => {
    const desk = createRationDesk();

    expect(desk.getMonthlyReport("2026-12").byArea).toEqual(emptyByArea());
  });

  it("counts served families in their saved areas", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
      area: "Lyari",
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
      area: "Korangi",
    })).ok).toBe(true);
    addStock(desk);

    expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);
    expect(desk.distribute("42101-2222222-2", "2026-12-20").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 0,
      Korangi: 1,
      Lyari: 1,
      Malir: 0,
    });
  });

  it("does not add an area outside the approved list", () => {
    const desk = createRationDesk();
    const report = desk.getMonthlyReport("2026-12");

    expect(Object.keys(report.byArea)).toEqual([...AREAS]);
  });
});

describe("Monthly stock usage", () => {
  it("returns all-zero stock usage for no distributions", () => {
    const desk = createRationDesk();

    expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual(emptyStockUsed());
  });

  it("sums one small package", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({ members: 4 })).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
  });

  it("sums one large package", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({ members: 5 })).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
  });

  it("sums mixed small and large packages", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
      members: 4,
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
      members: 5,
    })).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);
    expect(desk.distribute("42101-2222222-2", "2026-12-20").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
  });

  it("does not calculate usage from remaining stock", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed.flour).toBe(10);
  });
});

describe("Monthly eligible not-served families", () => {
  it("returns eligible families not served in registration order", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
      name: "Eligible One",
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
      name: "Eligible Two",
    })).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1111111-1", "2026-12-10").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual(["42101-*******-2"]);
  });

  it("includes every eligible family when no distributions occurred", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
    })).ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([
      "42101-*******-1",
      "42101-*******-2",
    ]);
  });

  it("excludes review and not-eligible families", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput({
      cnic: "42101-1111111-1",
      income: 32000,
      members: 4,
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-2222222-2",
      income: 32001,
      members: 4,
    })).ok).toBe(true);
    expect(desk.registerFamily(familyInput({
      cnic: "42101-3333333-3",
      income: 36001,
      members: 3,
    })).ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([
      "42101-*******-1",
    ]);
  });

  it("returns an empty notServed list when every eligible family was served", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([]);
  });

  it("masks report CNIC values", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([maskCnic("42101-1234567-1")]);
  });
});

describe("Monthly report integration and privacy", () => {
  it("supports a saved-data report workflow", () => {
    const firstDesk = createRationDesk();
    expect(firstDesk.registerFamily(familyInput()).ok).toBe(true);
    addStock(firstDesk);
    expect(firstDesk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);

    const restoredDesk = createRationDesk(firstDesk.getData());
    const report = restoredDesk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(1);
    expect(report.stockUsed.flour).toBe(10);
    expect(report.notServed).toEqual([]);
  });

  it("does not expose full CNIC values in report data", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(JSON.stringify(report).includes("42101-1234567-1")).toBe(false);
    expect(report.notServed).toEqual(["42101-*******-1"]);
  });

  it("preserves Families, Stock, and Distribution behavior after report generation", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(familyInput()).ok).toBe(true);
    addStock(desk);
    expect(desk.distribute("42101-1234567-1", "2026-12-14").ok).toBe(true);
    const before = desk.getData();

    desk.getMonthlyReport("2026-12");

    expect(desk.getData()).toEqual(before);
    expect(desk.getFamily("42101-1234567-1")?.status).toBe("eligible");
    expect(desk.getStock().flour).toBe(90);
  });
});
