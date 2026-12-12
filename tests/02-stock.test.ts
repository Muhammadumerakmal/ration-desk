import { describe, expect, it } from "vitest";
import {
  createRationDesk,
  type Item,
} from "../lib/ration-desk";

describe("Stock initialization", () => {
  it("starts every stock item at zero", () => {
    const desk = createRationDesk();

    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("returns one independent stock record for each desk", () => {
    const firstDesk = createRationDesk();
    const secondDesk = createRationDesk();

    expect(firstDesk.getStock()).toEqual(secondDesk.getStock());
  });
});

describe("Stock additions", () => {
  it.each([
    ["flour", 10],
    ["rice", 5],
    ["sugar", 2],
    ["oil", 4],
    ["daal", 3],
  ] as Array<[Item, number]>)(
    "adds positive whole-number quantity to %s",
    (item, quantity) => {
      const desk = createRationDesk();
      const before = desk.getStock();
      const result = desk.addStock(item, quantity);

      expect(result).toEqual({ ok: true });
      expect(desk.getStock()[item]).toBe(before[item] + quantity);
    },
  );

  it("adds stock to an existing quantity", () => {
    const desk = createRationDesk();

    expect(desk.addStock("flour", 10).ok).toBe(true);
    expect(desk.addStock("flour", 5).ok).toBe(true);
    expect(desk.getStock().flour).toBe(15);
  });

  it.each([0, -1, -100])(
    "rejects non-positive quantity %p without changing stock",
    (quantity) => {
      const desk = createRationDesk();
      const before = desk.getData();

      const result = desk.addStock("flour", quantity);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.length).toBeGreaterThan(0);
      }
      expect(desk.getData()).toEqual(before);
      expect(desk.getStock().flour).toBe(0);
    },
  );

  it.each([1.5, 0.25, Number.NaN])(
    "rejects invalid quantity %p without changing stock",
    (quantity) => {
      const desk = createRationDesk();
      const before = desk.getData();

      const result = desk.addStock("rice", quantity);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.length).toBeGreaterThan(0);
      }
      expect(desk.getData()).toEqual(before);
      expect(desk.getStock().rice).toBe(0);
    },
  );

  it("rejects an unknown stock item", () => {
    const desk = createRationDesk();
    const before = desk.getData();

    const result = desk.addStock("beans", 10);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.length).toBeGreaterThan(0);
    }
    expect(desk.getData()).toEqual(before);
  });

  it("keeps stock at zero after invalid additions", () => {
    const desk = createRationDesk();

    expect(desk.addStock("oil", 0).ok).toBe(false);
    expect(desk.addStock("oil", -2).ok).toBe(false);
    expect(desk.getStock().oil).toBe(0);
  });
});

describe("Stock inventory limits", () => {
  it("never allows any stock quantity to become negative", () => {
    const desk = createRationDesk();
    const before = desk.getData();

    const result = desk.addStock("daal", -1);

    expect(result.ok).toBe(false);
    expect(desk.getStock().daal).toBeGreaterThanOrEqual(0);
    expect(desk.getData()).toEqual(before);
  });

  it("preserves all stock quantities after an invalid operation", () => {
    const desk = createRationDesk();
    expect(desk.addStock("flour", 20).ok).toBe(true);
    expect(desk.addStock("oil", 4).ok).toBe(true);
    const before = desk.getData();

    expect(desk.addStock("sugar", 2.5).ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });
});

describe("Stock and low-stock contract", () => {
  it("returns low-stock items as an array", () => {
    const desk = createRationDesk();

    expect(Array.isArray(desk.getLowStockItems())).toBe(true);
  });

  it("does not invent a numeric low-stock warning threshold", () => {
    const desk = createRationDesk();
    const lowStockItems = desk.getLowStockItems();

    expect(lowStockItems).toEqual([]);
  });
});

describe("Stock package quantities", () => {
  it("does not change stock while registering a family", () => {
    const desk = createRationDesk();
    expect(desk.addStock("flour", 10).ok).toBe(true);
    expect(desk.addStock("rice", 5).ok).toBe(true);
    expect(desk.addStock("sugar", 2).ok).toBe(true);
    expect(desk.addStock("oil", 2).ok).toBe(true);
    expect(desk.addStock("daal", 2).ok).toBe(true);
    const beforeStock = desk.getStock();

    const result = desk.registerFamily({
      name: "Test Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Lyari",
      members: 4,
      income: 24000,
    });

    expect(result.ok).toBe(true);
    expect(desk.getStock()).toEqual(beforeStock);
  });

  it("keeps registered family data separate from stock data", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily({
      name: "Test Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Lyari",
      members: 5,
      income: 40000,
    }).ok).toBe(true);
    expect(desk.addStock("flour", 20).ok).toBe(true);

    expect(desk.getFamily("42101-1234567-1")).toMatchObject({
      name: "Test Family",
      members: 5,
    });
    expect(desk.getStock().flour).toBe(20);
  });
});

describe("Stock saved-data persistence", () => {
  it("restores stock and Families records from saved desk data", () => {
    const firstDesk = createRationDesk();
    expect(firstDesk.registerFamily({
      name: "Test Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Lyari",
      members: 4,
      income: 24000,
    }).ok).toBe(true);
    expect(firstDesk.addStock("flour", 15).ok).toBe(true);
    expect(firstDesk.addStock("oil", 3).ok).toBe(true);

    const restoredDesk = createRationDesk(firstDesk.getData());

    expect(restoredDesk.getFamily("42101-1234567-1")).toMatchObject({
      name: "Test Family",
      cnic: "42101-1234567-1",
    });
    expect(restoredDesk.getStock()).toEqual({
      flour: 15,
      rice: 0,
      sugar: 0,
      oil: 3,
      daal: 0,
    });
  });

  it("does not lose Families data after invalid stock operations", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily({
      name: "Test Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Lyari",
      members: 4,
      income: 24000,
    }).ok).toBe(true);
    const before = desk.getData();

    expect(desk.addStock("rice", -5).ok).toBe(false);
    expect(desk.getData()).toEqual(before);
    expect(desk.getFamily("42101-1234567-1")).toBeDefined();
  });

  it("keeps stock independent between desk instances", () => {
    const firstDesk = createRationDesk();
    const secondDesk = createRationDesk();

    expect(firstDesk.addStock("daal", 8).ok).toBe(true);

    expect(firstDesk.getStock().daal).toBe(8);
    expect(secondDesk.getStock().daal).toBe(0);
  });
});
