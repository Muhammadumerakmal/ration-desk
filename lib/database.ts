import { neon } from "@neondatabase/serverless";
import {
  AREAS,
  ITEMS,
  createRationDesk,
  type Area,
  type DeskData,
  type Family,
  type FamilyInput,
  type Item,
} from "./ration-desk";

type SavedData = {
  families: Family[];
  stock: Record<Item, number>;
  distributions: Array<{
    cnic: string;
    date: string;
    slip: string;
    package: Record<Item, number>;
  }>;
};

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(databaseUrl);
}

export async function ensureDatabase() {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS families (
      cnic text PRIMARY KEY,
      name text NOT NULL,
      phone text NOT NULL,
      area text NOT NULL,
      members integer NOT NULL,
      monthly_income integer NOT NULL,
      status text NOT NULL,
      registration_order bigint
    )
  `;

  await sql`
    ALTER TABLE families
    ADD COLUMN IF NOT EXISTS registration_order bigint
  `;

  await sql`
    ALTER TABLE families
    ADD COLUMN IF NOT EXISTS approved_by text
  `;

  await sql`
    WITH ordered AS (
      SELECT cnic, ROW_NUMBER() OVER (ORDER BY cnic) AS registration_order
      FROM families
      WHERE registration_order IS NULL
    )
    UPDATE families
    SET registration_order = ordered.registration_order
    FROM ordered
    WHERE families.cnic = ordered.cnic
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS stock (
      item text PRIMARY KEY,
      quantity integer NOT NULL CHECK (quantity >= 0)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS distributions (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      cnic text NOT NULL REFERENCES families(cnic),
      distribution_date date NOT NULL,
      slip text NOT NULL UNIQUE,
      month text,
      package jsonb NOT NULL
    )
  `;

  await sql`
    ALTER TABLE distributions
    ADD COLUMN IF NOT EXISTS month text
  `;

  await sql`
    UPDATE distributions
    SET month = to_char(distribution_date, 'YYYY-MM')
    WHERE month IS NULL
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS distributions_cnic_month_unique
    ON distributions (cnic, month)
  `;

  await sql`
    INSERT INTO stock (item, quantity)
    VALUES ('flour', 0), ('rice', 0), ('sugar', 0), ('oil', 0), ('daal', 0)
    ON CONFLICT (item) DO NOTHING
  `;
}

export async function loadDatabaseState(): Promise<DeskData> {
  await ensureDatabase();
  const sql = getSql();

  const familyRows = await sql`
    SELECT cnic, name, phone, area, members, monthly_income AS income, status, approved_by
    FROM families
    ORDER BY registration_order NULLS LAST, cnic
  ` as Array<{
    cnic: string;
    name: string;
    phone: string;
    area: string;
    members: number;
    income: number;
    status: "eligible" | "review" | "not_eligible";
    approved_by: string | null;
  }>;

  const stockRows = await sql`
    SELECT item, quantity FROM stock
  ` as Array<{ item: Item; quantity: number }>;

  const distributionRows = await sql`
    SELECT cnic, distribution_date::text AS date, slip, package
    FROM distributions
    ORDER BY distribution_date, id
  ` as Array<{
    cnic: string;
    date: string;
    slip: string;
    package: Record<Item, number>;
  }>;

  const stock: Record<Item, number> = {
    flour: 0,
    rice: 0,
    sugar: 0,
    oil: 0,
    daal: 0,
  };
  for (const row of stockRows) {
    if (ITEMS.includes(row.item)) {
      stock[row.item] = Number(row.quantity);
    }
  }

  const saved: SavedData = {
    families: familyRows.map((row) => {
      const family: Family = {
        name: row.name,
        cnic: row.cnic,
        phone: row.phone,
        area: row.area,
        members: Number(row.members),
        income: Number(row.income),
        status: row.status,
      };
      if (typeof row.approved_by === "string" && row.approved_by.length > 0) {
        family.approvedBy = row.approved_by;
      }
      return family;
    }),
    stock,
    distributions: distributionRows.map((row) => ({
      cnic: row.cnic,
      date: row.date,
      slip: row.slip,
      package: row.package,
    })),
  };

  return saved;
}

export async function importDatabaseState(saved: DeskData) {
  await ensureDatabase();
  const sql = getSql();

  const desk = createRationDesk(saved);
  const savedState = desk.getData() as SavedData;

  const queries = [
    sql`DELETE FROM distributions`,
    sql`DELETE FROM families`,
    sql`DELETE FROM stock`,
  ];

  for (const item of ITEMS) {
    queries.push(sql`
      INSERT INTO stock (item, quantity)
      VALUES (${item}, ${savedState.stock[item]})
    `);
  }

  for (const family of savedState.families) {
    const index = savedState.families.indexOf(family) + 1;
    queries.push(sql`
      INSERT INTO families (
        cnic,
        name,
        phone,
        area,
        members,
        monthly_income,
        status,
        registration_order,
        approved_by
      )
      VALUES (
        ${family.cnic},
        ${family.name},
        ${family.phone},
        ${family.area},
        ${family.members},
        ${family.income},
        ${family.status},
        ${index},
        ${family.approvedBy ?? null}
      )
    `);
  }

  for (const record of savedState.distributions) {
    queries.push(sql`
      INSERT INTO distributions (cnic, distribution_date, slip, month, package)
      VALUES (
        ${record.cnic},
        ${record.date}::date,
        ${record.slip},
        ${record.date.slice(0, 7)},
        ${JSON.stringify(record.package)}::jsonb
      )
    `);
  }

  await sql.transaction(queries);
  return loadDatabaseState();
}

export async function registerFamilyDatabase(input: FamilyInput) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const desk = createRationDesk(saved);
  const result = desk.registerFamily(input);
  if (!result.ok) {
    return result;
  }

  const sql = getSql();
  await sql`
    INSERT INTO families (
      cnic,
      name,
      phone,
      area,
      members,
      monthly_income,
      status,
      registration_order
    )
    VALUES (
      ${input.cnic},
      ${input.name.trim()},
      ${input.phone},
      ${input.area},
      ${input.members},
      ${input.income},
      ${result.status},
      (SELECT COALESCE(MAX(registration_order), 0) + 1 FROM families)
    )
  `;

  return { ok: true as const, status: result.status };
}

export async function addStockDatabase(item: string, quantity: number) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const desk = createRationDesk(saved);
  const result = desk.addStock(item, quantity);
  if (!result.ok) {
    return result;
  }

  const sql = getSql();
  await sql`
    UPDATE stock
    SET quantity = quantity + ${quantity}
    WHERE item = ${item}
  `;
  return { ok: true as const };
}

export async function distributeDatabase(cnic: string, date: string) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const desk = createRationDesk(saved);
  const result = desk.distribute(cnic, date);
  if (!result.ok) {
    return result;
  }

  const sql = getSql();
  await sql.transaction([
    sql`UPDATE stock SET quantity = quantity - ${result.package.flour} WHERE item = 'flour'`,
    sql`UPDATE stock SET quantity = quantity - ${result.package.rice} WHERE item = 'rice'`,
    sql`UPDATE stock SET quantity = quantity - ${result.package.sugar} WHERE item = 'sugar'`,
    sql`UPDATE stock SET quantity = quantity - ${result.package.oil} WHERE item = 'oil'`,
    sql`UPDATE stock SET quantity = quantity - ${result.package.daal} WHERE item = 'daal'`,
    sql`
      INSERT INTO distributions (cnic, distribution_date, slip, month, package)
      VALUES (
        ${cnic},
        ${date}::date,
        ${result.slip},
        ${date.slice(0, 7)},
        ${JSON.stringify(result.package)}::jsonb
      )
    `,
  ]);

  return result;
}

export async function getMonthlyReportDatabase(month: string) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const desk = createRationDesk(saved);
  return desk.getMonthlyReport(month);
}

export async function approveFamilyDatabase(cnic: string, approvedBy: string) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const desk = createRationDesk(saved);
  const result = desk.approveFamily(cnic, approvedBy);
  if (!result.ok) {
    return result;
  }

  const sql = getSql();
  await sql`
    UPDATE families
    SET status = 'eligible', approved_by = ${approvedBy.trim()}
    WHERE cnic = ${cnic}
  `;

  const data = await loadDatabaseState();
  return { ok: true as const, status: result.status, data };
}
