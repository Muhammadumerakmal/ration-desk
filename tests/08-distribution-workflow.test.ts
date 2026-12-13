import { describe, expect, it } from "vitest";
import {
  approveDistribution,
  createRationDesk,
  prepareDistribution,
  rejectDistribution,
  type DeskData,
} from "../lib/ration-desk";

const CNIC_1 = "42101-1234567-1";
const CNIC_2 = "42101-1234567-2";
const CNIC_3 = "42101-1234567-3";
const DATE = "2026-03-05";

/** An eligible family (4 members, Rs 10,000) with 100 of every item. */
function baseData(stockQuantity = 100): DeskData {
  const desk = createRationDesk();
  desk.registerFamily({
    name: "Test Family",
    cnic: CNIC_1,
    phone: "03001234567",
    area: "Orangi",
    members: 4,
    income: 10000,
  });
  for (const item of ["flour", "rice", "sugar", "oil", "daal"]) {
    desk.addStock(item, stockQuantity);
  }
  return desk.getData();
}

function distributionsOf(data: DeskData): Array<{
  cnic: string;
  date: string;
  slip: string;
  status?: string;
  preparedBy?: string;
  reviewedBy?: string;
  rejectReason?: string;
}> {
  return (data as { distributions: Array<Record<string, unknown>> }).distributions
    .map((record) => record as never);
}

function stockOf(data: DeskData): Record<string, number> {
  return { ...(data as { stock: Record<string, number> }).stock };
}

describe("prepareDistribution", () => {
  it("records a prepared distribution with a slip and does not touch stock", () => {
    const data = baseData();
    const stockBefore = stockOf(data);

    const result = prepareDistribution(data, CNIC_1, DATE, "Volunteer One");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.status).toBe("prepared");
    expect(result.slip).toBe("SLIP-1");
    expect(result.package).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
    expect(stockOf(result.data)).toEqual(stockBefore);
    const records = distributionsOf(result.data);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      cnic: CNIC_1,
      date: DATE,
      slip: "SLIP-1",
      status: "prepared",
      preparedBy: "Volunteer One",
    });
  });

  it("refuses an unknown CNIC and changes nothing", () => {
    const data = baseData();
    const result = prepareDistribution(data, "42101-9999999-9", DATE, "V");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("not registered");
    expect(distributionsOf(data)).toHaveLength(0);
  });

  it("refuses a family waiting for review", () => {
    const desk = createRationDesk();
    desk.registerFamily({
      name: "Review Family",
      cnic: CNIC_1,
      phone: "03001234567",
      area: "Lyari",
      members: 1,
      income: 10000,
    });
    const data = desk.getData();

    const result = prepareDistribution(data, CNIC_1, DATE, "V");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("supervisor review");
  });

  it("refuses a family that is not eligible", () => {
    const desk = createRationDesk();
    desk.registerFamily({
      name: "Rich Family",
      cnic: CNIC_1,
      phone: "03001234567",
      area: "Lyari",
      members: 1,
      income: 999999,
    });
    const data = desk.getData();

    const result = prepareDistribution(data, CNIC_1, DATE, "V");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("not eligible");
  });

  it("refuses a second distribution for the same family in the same month", () => {
    const first = prepareDistribution(baseData(), CNIC_1, DATE, "V");
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = prepareDistribution(
      first.data,
      CNIC_1,
      "2026-03-20",
      "V",
    );

    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.error).toContain("already");
  });

  it("allows a new prepare in the same month after a rejection", () => {
    const prepared = prepareDistribution(baseData(), CNIC_1, DATE, "V");
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;

    const rejected = rejectDistribution(
      prepared.data,
      CNIC_1,
      DATE,
      "Sup",
      "Stock short",
    );
    expect(rejected.ok).toBe(true);
    if (!rejected.ok) return;

    const again = prepareDistribution(rejected.data, CNIC_1, "2026-03-20", "V");
    expect(again.ok).toBe(true);
  });

  it("refuses an empty preparer name and a bad date", () => {
    const data = baseData();

    const noName = prepareDistribution(data, CNIC_1, DATE, "   ");
    expect(noName.ok).toBe(false);

    const badDate = prepareDistribution(data, CNIC_1, "14-03-2026", "V");
    expect(badDate.ok).toBe(false);

    expect(distributionsOf(data)).toHaveLength(0);
  });

  it("still prepares when stock is empty (stock is checked at approval)", () => {
    const result = prepareDistribution(baseData(0), CNIC_1, DATE, "V");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(stockOf(result.data).flour).toBe(0);
  });
});

describe("approveDistribution", () => {
  function prepared(): DeskData {
    const result = prepareDistribution(baseData(), CNIC_1, DATE, "Volunteer One");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("prepare failed");
    return result.data;
  }

  it("approves a prepared record, deducts stock and keeps the slip", () => {
    const data = prepared();

    const result = approveDistribution(data, CNIC_1, DATE, "Sup One");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.status).toBe("approved");
    expect(result.slip).toBe("SLIP-1");
    const stock = stockOf(result.data);
    expect(stock.flour).toBe(90);
    expect(stock.rice).toBe(95);
    expect(stock.sugar).toBe(98);
    expect(stock.oil).toBe(98);
    expect(stock.daal).toBe(98);
    const record = distributionsOf(result.data)[0];
    expect(record).toMatchObject({
      status: "approved",
      reviewedBy: "Sup One",
      preparedBy: "Volunteer One",
      slip: "SLIP-1",
    });
  });

  it("refuses when there is no prepared record and changes nothing", () => {
    const data = baseData();
    const result = approveDistribution(data, CNIC_1, DATE, "Sup");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("prepared");
    expect(distributionsOf(data)).toHaveLength(0);
  });

  it("refuses when stock is short and changes nothing", () => {
    const preparedShort = prepareDistribution(baseData(5), CNIC_1, DATE, "V");
    expect(preparedShort.ok).toBe(true);
    if (!preparedShort.ok) return;

    const result = approveDistribution(preparedShort.data, CNIC_1, DATE, "Sup");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("Insufficient stock for flour");
    expect(stockOf(preparedShort.data).flour).toBe(5);
    expect(distributionsOf(preparedShort.data)[0].status).toBe("prepared");
  });

  it("refuses a second approval", () => {
    const once = approveDistribution(prepared(), CNIC_1, DATE, "Sup");
    expect(once.ok).toBe(true);
    if (!once.ok) return;

    const twice = approveDistribution(once.data, CNIC_1, DATE, "Sup");
    expect(twice.ok).toBe(false);
    if (twice.ok) return;
    expect(twice.error).toContain("prepared");
  });

  it("refuses an empty reviewer name", () => {
    const result = approveDistribution(prepared(), CNIC_1, DATE, "  ");
    expect(result.ok).toBe(false);
  });

  it("refuses when the family became ineligible while prepared", () => {
    const data = prepared();
    const state = data as {
      families: Array<{ cnic: string; status: string }>;
    };
    state.families[0].status = "review";

    const result = approveDistribution(data, CNIC_1, DATE, "Sup");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("review");
  });
});

describe("rejectDistribution", () => {
  function prepared(): DeskData {
    const result = prepareDistribution(baseData(), CNIC_1, DATE, "V");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("prepare failed");
    return result.data;
  }

  it("rejects a prepared record without touching stock", () => {
    const data = prepared();
    const stockBefore = stockOf(data);

    const result = rejectDistribution(
      data,
      CNIC_1,
      DATE,
      "Sup One",
      "Family details need checking",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.status).toBe("rejected");
    expect(stockOf(result.data)).toEqual(stockBefore);
    const record = distributionsOf(result.data)[0];
    expect(record).toMatchObject({
      status: "rejected",
      reviewedBy: "Sup One",
      rejectReason: "Family details need checking",
    });
  });

  it("refuses an empty reason and changes nothing", () => {
    const data = prepared();
    const result = rejectDistribution(data, CNIC_1, DATE, "Sup", "   ");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("reason");
    expect(distributionsOf(data)[0].status).toBe("prepared");
  });

  it("refuses when there is no prepared record", () => {
    const result = rejectDistribution(baseData(), CNIC_1, DATE, "Sup", "nope");
    expect(result.ok).toBe(false);
  });

  it("refuses a second rejection", () => {
    const once = rejectDistribution(prepared(), CNIC_1, DATE, "Sup", "reason");
    expect(once.ok).toBe(true);
    if (!once.ok) return;

    const twice = rejectDistribution(once.data, CNIC_1, DATE, "Sup", "again");
    expect(twice.ok).toBe(false);
  });

  it("refuses an empty reviewer name", () => {
    const result = rejectDistribution(prepared(), CNIC_1, DATE, "  ", "reason");
    expect(result.ok).toBe(false);
  });
});

describe("Monthly report with workflow statuses", () => {
  it("counts only approved distributions, not prepared or rejected", () => {
    const desk = createRationDesk();
    for (const [index, cnic] of [CNIC_1, CNIC_2, CNIC_3].entries()) {
      desk.registerFamily({
        name: `Family ${index + 1}`,
        cnic,
        phone: "03001234567",
        area: "Orangi",
        members: 4,
        income: 10000,
      });
    }
    for (const item of ["flour", "rice", "sugar", "oil", "daal"]) {
      desk.addStock(item, 100);
    }
    let data = desk.getData();

    const approved = prepareDistribution(data, CNIC_1, DATE, "V");
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    data = approved.data;

    const approvedAgain = approveDistribution(data, CNIC_1, DATE, "Sup");
    expect(approvedAgain.ok).toBe(true);
    if (!approvedAgain.ok) return;
    data = approvedAgain.data;

    const preparedB = prepareDistribution(data, CNIC_2, "2026-03-06", "V");
    expect(preparedB.ok).toBe(true);
    if (!preparedB.ok) return;
    data = preparedB.data;

    const preparedC = prepareDistribution(data, CNIC_3, "2026-03-07", "V");
    expect(preparedC.ok).toBe(true);
    if (!preparedC.ok) return;
    data = preparedC.data;

    const rejectedC = rejectDistribution(
      data,
      CNIC_3,
      "2026-03-07",
      "Sup",
      "wrong area",
    );
    expect(rejectedC.ok).toBe(true);
    if (!rejectedC.ok) return;
    data = rejectedC.data;

    const report = createRationDesk(data).getMonthlyReport("2026-03");

    expect(report.familiesServed).toBe(1);
    expect(report.byArea.Orangi).toBe(1);
    expect(report.stockUsed).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
    expect(report.notServed).toHaveLength(2);
  });

  it("keeps the legacy immediate distribute working as an approved record", () => {
    const desk = createRationDesk(baseData());
    const result = desk.distribute(CNIC_1, DATE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const records = distributionsOf(desk.getData());
    expect(records[0].status).toBe("approved");
    expect(desk.getStock().flour).toBe(90);
  });

  it("lets a rejected record free the month for the immediate distribute path", () => {
    const prepared = prepareDistribution(baseData(), CNIC_1, DATE, "V");
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;

    const rejected = rejectDistribution(
      prepared.data,
      CNIC_1,
      DATE,
      "Sup",
      "check again",
    );
    expect(rejected.ok).toBe(true);
    if (!rejected.ok) return;

    const desk = createRationDesk(rejected.data);
    desk.addStock("flour", 100);
    desk.addStock("rice", 100);
    desk.addStock("sugar", 100);
    desk.addStock("oil", 100);
    desk.addStock("daal", 100);

    const result = desk.distribute(CNIC_1, "2026-03-20");
    expect(result.ok).toBe(true);
  });
});
