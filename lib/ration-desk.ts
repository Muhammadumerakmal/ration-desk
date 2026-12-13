/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

const SMALL_PACKAGE: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

const LARGE_PACKAGE: Record<Item, number> = {
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
};

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status; approvedBy?: string };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

/**
 * Where a distribution is in the prepare/approve workflow.
 * `prepared` waits for a supervisor, `approved` has left the shelf,
 * `rejected` was refused (it does not block a retry that month).
 */
export type DistributionStatus = "prepared" | "approved" | "rejected";

/** One ration hand-out: either waiting, done or refused. */
export type DistributionRecord = {
  cnic: string;
  date: string;
  slip: string;
  package: Record<Item, number>;
  status: DistributionStatus;
  preparedBy?: string;
  reviewedBy?: string;
  rejectReason?: string;
};

type SavedDeskData = {
  families: Family[];
  stock: Record<Item, number>;
  distributions: DistributionRecord[];
};

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  approveFamily(cnic: string, approvedBy: string): Result<{ status: Status }>;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  if (/^\d{5}-\d{7}-\d$/.test(cnic)) {
    return cnic.replace(/-\d{7}-/, "-*******-");
  }
  return "***************";
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  function readSavedData(value: DeskData): SavedDeskData {
    if (typeof value !== "object" || value === null) {
      return {
        families: [],
        stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
        distributions: [],
      };
    }

    const candidate = value as {
      families?: unknown;
      stock?: unknown;
      distributions?: unknown;
    };

    const families: Family[] = [];
    if (Array.isArray(candidate.families)) {
      for (const item of candidate.families) {
        if (typeof item !== "object" || item === null) {
          continue;
        }
        const family = item as Partial<Family>;
        if (
          typeof family.name === "string" &&
          typeof family.cnic === "string" &&
          typeof family.phone === "string" &&
          typeof family.area === "string" &&
          typeof family.members === "number" &&
          typeof family.income === "number" &&
          (family.status === "eligible" ||
            family.status === "review" ||
            family.status === "not_eligible")
        ) {
          const savedFamily: Family = {
            name: family.name,
            cnic: family.cnic,
            phone: family.phone,
            area: family.area,
            members: family.members,
            income: family.income,
            status: family.status,
          };
          if (
            typeof family.approvedBy === "string" &&
            family.approvedBy.trim().length > 0
          ) {
            savedFamily.approvedBy = family.approvedBy;
          }
          families.push(savedFamily);
        }
      }
    }

    const stock: Record<Item, number> = {
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    };
    if (typeof candidate.stock === "object" && candidate.stock !== null) {
      const savedStock = candidate.stock as Partial<Record<Item, number>>;
      for (const item of ITEMS) {
        const quantity = savedStock[item];
        if (
          typeof quantity === "number" &&
          Number.isFinite(quantity) &&
          Number.isInteger(quantity) &&
          quantity >= 0
        ) {
          stock[item] = quantity;
        }
      }
    }

    const distributions: DistributionRecord[] = [];
    if (Array.isArray(candidate.distributions)) {
      for (const item of candidate.distributions) {
        if (typeof item !== "object" || item === null) {
          continue;
        }
        const record = item as Partial<DistributionRecord> & {
          status?: unknown;
          preparedBy?: unknown;
          reviewedBy?: unknown;
          rejectReason?: unknown;
        };
        if (
          typeof record.cnic === "string" &&
          typeof record.date === "string" &&
          typeof record.slip === "string" &&
          typeof record.package === "object" &&
          record.package !== null
        ) {
          const recordCnic = record.cnic;
          const recordDate = record.date;
          const recordSlip = record.slip;
          const recordStatus: DistributionStatus =
            record.status === "prepared" ||
            record.status === "approved" ||
            record.status === "rejected"
              ? record.status
              : "approved";
          const recordPreparedBy =
            typeof record.preparedBy === "string" ? record.preparedBy : undefined;
          const recordReviewedBy =
            typeof record.reviewedBy === "string" ? record.reviewedBy : undefined;
          const recordRejectReason =
            typeof record.rejectReason === "string"
              ? record.rejectReason
              : undefined;
          const savedPackage = record.package as Partial<Record<Item, number>>;
          let packageValid = true;
          const packageRecord: Record<Item, number> = {
            flour: 0,
            rice: 0,
            sugar: 0,
            oil: 0,
            daal: 0,
          };
          for (const itemName of ITEMS) {
            const quantity = savedPackage[itemName];
            if (
              typeof quantity !== "number" ||
              !Number.isFinite(quantity) ||
              !Number.isInteger(quantity) ||
              quantity < 0
            ) {
              packageValid = false;
              break;
            }
            packageRecord[itemName] = quantity;
          }
          if (packageValid) {
            const record: DistributionRecord = {
              cnic: recordCnic,
              date: recordDate,
              slip: recordSlip,
              package: packageRecord,
              status: recordStatus,
            };
            if (typeof recordPreparedBy === "string" && recordPreparedBy.length > 0) {
              record.preparedBy = recordPreparedBy;
            }
            if (typeof recordReviewedBy === "string" && recordReviewedBy.length > 0) {
              record.reviewedBy = recordReviewedBy;
            }
            if (typeof recordRejectReason === "string" && recordRejectReason.length > 0) {
              record.rejectReason = recordRejectReason;
            }
            distributions.push(record);
          }
        }
      }
    }
    return { families, stock, distributions };
  }

  let data = readSavedData(saved);

  function cloneData(): SavedDeskData {
    return {
      families: data.families.map((family) => ({ ...family })),
      stock: { ...data.stock },
      distributions: data.distributions.map((record) => ({
        ...record,
        package: { ...record.package },
      })),
    };
  }

  function isValidWholeNumber(value: number): boolean {
    return typeof value === "number" &&
      Number.isFinite(value) &&
      Number.isInteger(value);
  }

  function calculateStatus(family: FamilyInput): Status {
    if (family.income <= family.members * 8000) {
      return "eligible";
    }
    if (family.income <= family.members * 12000) {
      return "review";
    }
    return "not_eligible";
  }

  function registerFamily(input: FamilyInput): Result<{ status: Status }> {
    if (typeof input !== "object" || input === null) {
      return { ok: false, error: "Family information is required." };
    }

    if (typeof input.name !== "string" || input.name.trim().length === 0) {
      return { ok: false, error: "Head of family name is required." };
    }

    if (!/^\d{5}-\d{7}-\d$/.test(input.cnic)) {
      return { ok: false, error: "CNIC must look like 42101-1234567-1." };
    }

    if (!/^03\d{9}$/.test(input.phone)) {
      return { ok: false, error: "Phone must be 11 digits and start with 03." };
    }

    if (!AREAS.includes(input.area as Area)) {
      return { ok: false, error: "Select one of the approved areas." };
    }

    if (
      !isValidWholeNumber(input.members) ||
      input.members < 1 ||
      input.members > 20
    ) {
      return { ok: false, error: "Family members must be a whole number from 1 to 20." };
    }

    if (
      !isValidWholeNumber(input.income) ||
      input.income < 0
    ) {
      return { ok: false, error: "Monthly income must be a whole number of rupees." };
    }

    if (data.families.some((family) => family.cnic === input.cnic)) {
      return { ok: false, error: "This CNIC is already registered." };
    }

    const status = calculateStatus(input);
    const family: Family = {
      name: input.name.trim(),
      cnic: input.cnic,
      phone: input.phone,
      area: input.area,
      members: input.members,
      income: input.income,
      status,
    };

    data = {
      ...data,
      families: [...data.families, family],
    };

    return { ok: true, status };
  }

  function getFamily(cnic: string): Family | undefined {
    const family = data.families.find((item) => item.cnic === cnic);
    return family ? { ...family } : undefined;
  }

  /**
   * A supervisor approves a family waiting for review: the family becomes
   * eligible and the supervisor's own name is kept on it.
   * Anything else is refused and nothing is saved.
   */
  function approveFamily(
    cnic: string,
    approvedBy: string,
  ): Result<{ status: Status }> {
    if (typeof cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
      return { ok: false, error: "CNIC must look like 42101-1234567-1." };
    }

    if (typeof approvedBy !== "string" || approvedBy.trim().length === 0) {
      return { ok: false, error: "Supervisor name is required." };
    }

    const family = data.families.find((item) => item.cnic === cnic);
    if (!family) {
      return { ok: false, error: "This CNIC is not registered." };
    }

    if (family.status !== "review") {
      return {
        ok: false,
        error: "Only families waiting for supervisor review can be approved.",
      };
    }

    data = {
      ...data,
      families: data.families.map((item) =>
        item.cnic === cnic
          ? { ...item, status: "eligible" as Status, approvedBy: approvedBy.trim() }
          : item,
      ),
    };

    return { ok: true, status: "eligible" };
  }

  function getStock(): Record<Item, number> {
    return { ...data.stock };
  }

  function addStock(item: string, quantity: number): Result {
    if (!ITEMS.includes(item as Item)) {
      return { ok: false, error: "Select one of the five stock items." };
    }

    if (
      typeof quantity !== "number" ||
      !Number.isFinite(quantity) ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return { ok: false, error: "Stock quantity must be a whole number above 0." };
    }

    const stockItem = item as Item;
    const currentQuantity = data.stock[stockItem];
    if (currentQuantity + quantity < 0) {
      return { ok: false, error: "Stock cannot go below 0." };
    }

    data = {
      ...data,
      stock: {
        ...data.stock,
        [stockItem]: currentQuantity + quantity,
      },
    };
    return { ok: true };
  }

  function getLowStockItems(): Item[] {
    return [];
  }

  function distribute(
    cnic: string,
    date: string,
  ): Result<{ slip: string; package: Record<Item, number> }> {
    if (typeof cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
      return { ok: false, error: "CNIC must look like 42101-1234567-1." };
    }

    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return { ok: false, error: "Distribution date must look like 2026-12-14." };
    }

    const family = data.families.find((item) => item.cnic === cnic);
    if (!family) {
      return { ok: false, error: "This CNIC is not registered." };
    }

    if (family.status === "review") {
      return { ok: false, error: "This family needs supervisor review." };
    }
    if (family.status === "not_eligible") {
      return { ok: false, error: "This family is not eligible for ration." };
    }

    const month = date.slice(0, 7);
    const alreadyDistributed = data.distributions.some(
      (record) =>
        record.cnic === cnic &&
        record.date.slice(0, 7) === month &&
        record.status !== "rejected",
    );
    if (alreadyDistributed) {
      return { ok: false, error: "This family already received ration this month." };
    }

    const packageRecord =
      family.members >= 5 ? { ...LARGE_PACKAGE } : { ...SMALL_PACKAGE };

    for (const item of ITEMS) {
      if (data.stock[item] < packageRecord[item]) {
        return {
          ok: false,
          error: `Insufficient stock for ${item}.`,
        };
      }
    }

    const reducedStock: Record<Item, number> = { ...data.stock };
    for (const item of ITEMS) {
      reducedStock[item] -= packageRecord[item];
    }

    const slip = `SLIP-${data.distributions.length + 1}`;
    const distributionRecord: DistributionRecord = {
      cnic,
      date,
      slip,
      package: { ...packageRecord },
      status: "approved",
    };

    data = {
      ...data,
      stock: reducedStock,
      distributions: [...data.distributions, distributionRecord],
    };

    return { ok: true, slip, package: { ...packageRecord } };
  }

  function getMonthlyReport(month: string): MonthlyReport {
    const emptyReport: MonthlyReport = {
      familiesServed: 0,
      byArea: {
        "Naya Nazimabad": 0,
        Orangi: 0,
        Korangi: 0,
        Lyari: 0,
        Malir: 0,
      },
      stockUsed: {
        flour: 0,
        rice: 0,
        sugar: 0,
        oil: 0,
        daal: 0,
      },
      notServed: [],
    };

    if (
      typeof month !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {
      return emptyReport;
    }

    const servedCnicSet = new Set<string>();
    const distributionsInMonth = data.distributions.filter(
      (record) =>
        record.date.slice(0, 7) === month && record.status === "approved",
    );

    for (const record of distributionsInMonth) {
      servedCnicSet.add(record.cnic);
      for (const item of ITEMS) {
        emptyReport.stockUsed[item] += record.package[item];
      }
    }

    emptyReport.familiesServed = servedCnicSet.size;

    for (const cnic of servedCnicSet) {
      const family = data.families.find((item) => item.cnic === cnic);
      if (family && AREAS.includes(family.area as Area)) {
        emptyReport.byArea[family.area as Area] += 1;
      }
    }

    for (const family of data.families) {
      if (
        family.status === "eligible" &&
        !servedCnicSet.has(family.cnic)
      ) {
        emptyReport.notServed.push(maskCnic(family.cnic));
      }
    }

    return emptyReport;
  }

  function getData(): DeskData {
    return cloneData();
  }

  return {
    registerFamily,
    getFamily,
    approveFamily,
    addStock,
    getStock,
    getLowStockItems,
    distribute,
    getMonthlyReport,
    getData,
  };
}

/**
 * Prepare a distribution (level 4 workflow): the family is checked and a
 * slip is assigned, but no stock moves yet. A supervisor approves or
 * rejects the prepared record later. Rejected attempts do not block a
 * retry in the same month.
 */
export function prepareDistribution(
  data: DeskData,
  cnic: string,
  date: string,
  preparedBy: string,
): Result<{
  status: "prepared";
  slip: string;
  package: Record<Item, number>;
  data: DeskData;
}> {
  if (typeof cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
    return { ok: false, error: "CNIC must look like 42101-1234567-1." };
  }

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "Distribution date must look like 2026-12-14." };
  }

  if (typeof preparedBy !== "string" || preparedBy.trim().length === 0) {
    return { ok: false, error: "Prepared by name is required." };
  }

  const state = createRationDesk(data).getData() as SavedDeskData;
  const family = state.families.find((item) => item.cnic === cnic);
  if (!family) {
    return { ok: false, error: "This CNIC is not registered." };
  }
  if (family.status === "review") {
    return { ok: false, error: "This family needs supervisor review." };
  }
  if (family.status === "not_eligible") {
    return { ok: false, error: "This family is not eligible for ration." };
  }

  const month = date.slice(0, 7);
  const alreadyDistributed = state.distributions.some(
    (record) =>
      record.cnic === cnic &&
      record.date.slice(0, 7) === month &&
      record.status !== "rejected",
  );
  if (alreadyDistributed) {
    return { ok: false, error: "This family already received ration this month." };
  }

  const packageRecord =
    family.members >= 5 ? { ...LARGE_PACKAGE } : { ...SMALL_PACKAGE };
  const slip = `SLIP-${state.distributions.length + 1}`;
  const record: DistributionRecord = {
    cnic,
    date,
    slip,
    package: { ...packageRecord },
    status: "prepared",
    preparedBy: preparedBy.trim(),
  };

  return {
    ok: true,
    status: "prepared",
    slip,
    package: { ...packageRecord },
    data: {
      ...state,
      distributions: [...state.distributions, record],
    },
  };
}

/**
 * Approve a prepared distribution: every package item is checked against
 * the stock first, then the stock is reduced and the reviewer is kept.
 * Short stock refuses and changes nothing.
 */
export function approveDistribution(
  data: DeskData,
  cnic: string,
  date: string,
  reviewedBy: string,
): Result<{
  status: "approved";
  slip: string;
  package: Record<Item, number>;
  data: DeskData;
}> {
  if (typeof cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
    return { ok: false, error: "CNIC must look like 42101-1234567-1." };
  }

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "Distribution date must look like 2026-12-14." };
  }

  if (typeof reviewedBy !== "string" || reviewedBy.trim().length === 0) {
    return { ok: false, error: "Reviewer name is required." };
  }

  const state = createRationDesk(data).getData() as SavedDeskData;
  const record = state.distributions.find(
    (item) =>
      item.cnic === cnic && item.date === date && item.status === "prepared",
  );
  if (!record) {
    return {
      ok: false,
      error: "There is no prepared distribution to approve for this family on that date.",
    };
  }

  const family = state.families.find((item) => item.cnic === cnic);
  if (!family) {
    return { ok: false, error: "This CNIC is not registered." };
  }
  if (family.status === "review") {
    return { ok: false, error: "This family needs supervisor review." };
  }
  if (family.status === "not_eligible") {
    return { ok: false, error: "This family is not eligible for ration." };
  }

  for (const item of ITEMS) {
    if (state.stock[item] < record.package[item]) {
      return { ok: false, error: `Insufficient stock for ${item}.` };
    }
  }

  const reducedStock: Record<Item, number> = { ...state.stock };
  for (const item of ITEMS) {
    reducedStock[item] -= record.package[item];
  }

  const distributions = state.distributions.map((item) =>
    item === record
      ? { ...item, status: "approved" as const, reviewedBy: reviewedBy.trim() }
      : item,
  );

  return {
    ok: true,
    status: "approved",
    slip: record.slip,
    package: { ...record.package },
    data: { ...state, stock: reducedStock, distributions },
  };
}

/**
 * Reject a prepared distribution with a reason: the record is refused but
 * no stock moves and the family may prepare again in the same month.
 */
export function rejectDistribution(
  data: DeskData,
  cnic: string,
  date: string,
  reviewedBy: string,
  reason: string,
): Result<{ status: "rejected"; data: DeskData }> {
  if (typeof cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
    return { ok: false, error: "CNIC must look like 42101-1234567-1." };
  }

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "Distribution date must look like 2026-12-14." };
  }

  if (typeof reviewedBy !== "string" || reviewedBy.trim().length === 0) {
    return { ok: false, error: "Reviewer name is required." };
  }

  if (typeof reason !== "string" || reason.trim().length === 0) {
    return { ok: false, error: "Rejection reason is required." };
  }

  const state = createRationDesk(data).getData() as SavedDeskData;
  const record = state.distributions.find(
    (item) =>
      item.cnic === cnic && item.date === date && item.status === "prepared",
  );
  if (!record) {
    return {
      ok: false,
      error: "There is no prepared distribution to reject for this family on that date.",
    };
  }

  const distributions = state.distributions.map((item) =>
    item === record
      ? {
          ...item,
          status: "rejected" as const,
          reviewedBy: reviewedBy.trim(),
          rejectReason: reason.trim(),
        }
      : item,
  );

  return {
    ok: true,
    status: "rejected",
    data: { ...state, distributions },
  };
}
