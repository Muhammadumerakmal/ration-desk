import { neon } from "@neondatabase/serverless";
import {
  AREAS,
  ITEMS,
  createRationDesk,
  prepareDistribution,
  approveDistribution,
  rejectDistribution,
  type Area,
  type DeskData,
  type DistributionStatus,
  type Family,
  type FamilyInput,
  type Item,
} from "./ration-desk";
import { parseAdminEmails } from "./auth/roles";

type SavedData = {
  families: Family[];
  stock: Record<Item, number>;
  distributions: Array<{
    cnic: string;
    date: string;
    slip: string;
    package: Record<Item, number>;
    status: DistributionStatus;
    preparedBy?: string;
    reviewedBy?: string;
    rejectReason?: string;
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
    INSERT INTO stock (item, quantity)
    VALUES ('flour', 0), ('rice', 0), ('sugar', 0), ('oil', 0), ('daal', 0)
    ON CONFLICT (item) DO NOTHING
  `;

  await sql`
    ALTER TABLE distributions
    ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'approved'
  `;

  await sql`
    ALTER TABLE distributions
    ADD COLUMN IF NOT EXISTS prepared_by text
  `;

  await sql`
    ALTER TABLE distributions
    ADD COLUMN IF NOT EXISTS reviewed_by text
  `;

  await sql`
    ALTER TABLE distributions
    ADD COLUMN IF NOT EXISTS reject_reason text
  `;

  // A rejected distribution must not keep the family's month slot,
  // so the unique index only covers prepared and approved records.
  // The swap runs once: only when the index is missing or still full.
  const indexRows = (await sql`
    SELECT indexdef FROM pg_indexes
    WHERE indexname = 'distributions_cnic_month_unique'
      AND tablename = 'distributions'
  `) as Array<{ indexdef: string }>;
  if (indexRows.length === 0) {
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS distributions_cnic_month_unique
      ON distributions (cnic, month)
      WHERE status <> 'rejected'
    `;
  } else if (!indexRows[0].indexdef.includes("WHERE")) {
    await sql`DROP INDEX IF EXISTS distributions_cnic_month_unique`;
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS distributions_cnic_month_unique
      ON distributions (cnic, month)
      WHERE status <> 'rejected'
    `;
  }

  await sql`
    CREATE TABLE IF NOT EXISTS app_users (
      email text PRIMARY KEY,
      name text NOT NULL,
      role text NOT NULL DEFAULT 'volunteer',
      status text NOT NULL DEFAULT 'active',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      at timestamptz NOT NULL DEFAULT now(),
      actor text NOT NULL,
      action text NOT NULL,
      target text NOT NULL,
      detail text
    )
  `;

  // Seed Better Auth admin for ADMIN_EMAILS so the admin API (create user)
  // accepts this account. Non-fatal if the auth schema is not writable.
  const adminEmails = parseAdminEmails(process.env.ADMIN_EMAILS);
  for (const email of adminEmails) {
    try {
      await sql`
        UPDATE neon_auth."user"
        SET role = 'admin'
        WHERE lower(email) = ${email} AND role IS DISTINCT FROM 'admin'
      `;
    } catch {
      console.warn(
        `Could not set auth admin role for ${email}; user creation may be refused.`,
      );
    }
  }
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
    SELECT
      cnic,
      distribution_date::text AS date,
      slip,
      package,
      status,
      prepared_by,
      reviewed_by,
      reject_reason
    FROM distributions
    ORDER BY distribution_date, id
  ` as Array<{
    cnic: string;
    date: string;
    slip: string;
    package: Record<Item, number>;
    status: DistributionStatus | null;
    prepared_by: string | null;
    reviewed_by: string | null;
    reject_reason: string | null;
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
    distributions: distributionRows.map((row) => {
      const record: SavedData["distributions"][number] = {
        cnic: row.cnic,
        date: row.date,
        slip: row.slip,
        package: row.package,
        status:
          row.status === "prepared" || row.status === "rejected"
            ? row.status
            : "approved",
      };
      if (typeof row.prepared_by === "string" && row.prepared_by.length > 0) {
        record.preparedBy = row.prepared_by;
      }
      if (typeof row.reviewed_by === "string" && row.reviewed_by.length > 0) {
        record.reviewedBy = row.reviewed_by;
      }
      if (typeof row.reject_reason === "string" && row.reject_reason.length > 0) {
        record.rejectReason = row.reject_reason;
      }
      return record;
    }),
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
      INSERT INTO distributions (
        cnic,
        distribution_date,
        slip,
        month,
        package,
        status,
        prepared_by,
        reviewed_by,
        reject_reason
      )
      VALUES (
        ${record.cnic},
        ${record.date}::date,
        ${record.slip},
        ${record.date.slice(0, 7)},
        ${JSON.stringify(record.package)}::jsonb,
        ${record.status},
        ${record.preparedBy ?? null},
        ${record.reviewedBy ?? null},
        ${record.rejectReason ?? null}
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

export type AppUser = {
  email: string;
  name: string;
  role: "admin" | "supervisor" | "volunteer";
  status: "active" | "deactivated";
  createdAt: string;
  updatedAt: string;
};

export type AuditEntry = {
  id: number;
  at: string;
  actor: string;
  action: string;
  target: string;
  detail: string | null;
};

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  );
}

function toAppUser(row: {
  email: string;
  name: string;
  role: string;
  status: string;
  created_at: string;
  updated_at: string;
}): AppUser {
  return {
    email: row.email,
    name: row.name,
    role: row.role === "admin" || row.role === "supervisor" ? row.role : "volunteer",
    status: row.status === "active" ? "active" : "deactivated",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** One saved user row, or null when the email has never been seen. */
export async function getAppUserDatabase(email: string): Promise<AppUser | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    SELECT       email,
      name,
      role,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
    FROM app_users
    WHERE email = ${email.toLowerCase()}
  ` as Array<{
    email: string;
    name: string;
    role: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
  return rows.length > 0 ? toAppUser(rows[0]) : null;
}

/**
 * First sight of an email: save the seeded role once. A saved row always
 * wins afterwards, so environment lists only seed the first lookup.
 */
export async function ensureAppUserDatabase(
  email: string,
  name: string,
  role: AppUser["role"],
): Promise<AppUser> {
  await ensureDatabase();
  const sql = getSql();
  const cleanEmail = email.toLowerCase();
  await sql`
    INSERT INTO app_users (email, name, role)
    VALUES (${cleanEmail}, ${name}, ${role})
    ON CONFLICT (email) DO NOTHING
  `;
  const row = await getAppUserDatabase(cleanEmail);
  if (!row) {
    throw new Error("The account could not be loaded.");
  }
  return row;
}

/** Every saved user, newest first. */
export async function listUsersDatabase(): Promise<AppUser[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    SELECT       email,
      name,
      role,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
    FROM app_users
    ORDER BY created_at DESC, email
  ` as Array<{
    email: string;
    name: string;
    role: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
  return rows.map(toAppUser);
}

/** Saves a new app user (the auth account is created separately). */
export async function createAppUserDatabase(input: {
  email: string;
  name: string;
  role: AppUser["role"];
}): Promise<AppUser> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO app_users (email, name, role)
    VALUES (${input.email.toLowerCase()}, ${input.name}, ${input.role})
    RETURNING       email,
      name,
      role,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
  ` as Array<{
    email: string;
    name: string;
    role: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
  if (rows.length === 0) {
    throw new Error("The account could not be created.");
  }
  return toAppUser(rows[0]);
}

/** Changes a saved user's role. */
export async function setAppUserRoleDatabase(
  email: string,
  role: AppUser["role"],
): Promise<AppUser | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    UPDATE app_users
    SET role = ${role}, updated_at = now()
    WHERE email = ${email.toLowerCase()}
    RETURNING       email,
      name,
      role,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
  ` as Array<{
    email: string;
    name: string;
    role: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
  return rows.length > 0 ? toAppUser(rows[0]) : null;
}

/** Activates or deactivates a saved user. */
export async function setAppUserStatusDatabase(
  email: string,
  status: AppUser["status"],
): Promise<AppUser | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    UPDATE app_users
    SET status = ${status}, updated_at = now()
    WHERE email = ${email.toLowerCase()}
    RETURNING       email,
      name,
      role,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
  ` as Array<{
    email: string;
    name: string;
    role: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
  return rows.length > 0 ? toAppUser(rows[0]) : null;
}

/** Appends one audit entry. Nothing is ever edited or deleted here. */
export async function writeAuditDatabase(
  actor: string,
  action: string,
  target: string,
  detail?: string,
): Promise<void> {
  await ensureDatabase();
  const sql = getSql();
  await sql`
    INSERT INTO audit_logs (actor, action, target, detail)
    VALUES (${actor}, ${action}, ${target}, ${detail ?? null})
  `;
}

/** The audit log, newest first. */
export async function listAuditDatabase(limit = 200): Promise<AuditEntry[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = await sql`
    SELECT id, at::text AS at, actor, action, target, detail
    FROM audit_logs
    ORDER BY id DESC
    LIMIT ${limit}
  ` as Array<{
    id: number;
    at: string;
    actor: string;
    action: string;
    target: string;
    detail: string | null;
  }>;
  return rows;
}

/**
 * Prepares a distribution in the database: validated by the pure rules,
 * stored with status `prepared`, no stock change. A concurrent duplicate
 * is refused by the partial unique index.
 */
export async function prepareDistributionDatabase(
  cnic: string,
  date: string,
  preparedBy: string,
) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const result = prepareDistribution(saved, cnic, date, preparedBy);
  if (!result.ok) {
    return result;
  }

  const sql = getSql();
  try {
    await sql`
      INSERT INTO distributions (
        cnic, distribution_date, slip, month, package, status, prepared_by
      )
      VALUES (
        ${cnic},
        ${date}::date,
        ${result.slip},
        ${date.slice(0, 7)},
        ${JSON.stringify(result.package)}::jsonb,
        'prepared',
        ${preparedBy.trim()}
      )
    `;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false as const,
        error: "This family already received ration this month.",
      };
    }
    throw error;
  }

  const data = await loadDatabaseState();
  return {
    ok: true as const,
    status: result.status,
    slip: result.slip,
    package: result.package,
    data,
  };
}

/**
 * Approves a prepared distribution atomically: the claim and the stock
 * deduction run in one statement, guarded by the prepared status and the
 * current stock, so a refusal never changes anything.
 */
export async function approveDistributionDatabase(
  cnic: string,
  date: string,
  reviewedBy: string,
) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const check = approveDistribution(saved, cnic, date, reviewedBy);
  if (!check.ok) {
    return check;
  }

  const sql = getSql();
  const rows = await sql`
    WITH claimed AS (
      UPDATE distributions
      SET status = 'approved', reviewed_by = ${reviewedBy.trim()}
      WHERE cnic = ${cnic}
        AND distribution_date = ${date}::date
        AND status = 'prepared'
        AND NOT EXISTS (
          SELECT 1 FROM stock s
          WHERE s.quantity < (distributions.package->>s.item)::int
        )
      RETURNING package
    ),
    deducted AS (
      UPDATE stock
      SET quantity = quantity - (claimed.package->>stock.item)::int
      FROM claimed
      WHERE stock.quantity >= (claimed.package->>stock.item)::int
      RETURNING stock.item
    )
    SELECT
      (SELECT count(*) FROM claimed) AS claimed,
      (SELECT count(*) FROM deducted) AS deducted
  ` as Array<{ claimed: number | string; deducted: number | string }>;

  const claimed = Number(rows[0]?.claimed ?? 0);
  if (claimed === 0) {
    const fresh = await loadDatabaseState();
    const retry = approveDistribution(fresh, cnic, date, reviewedBy);
    if (!retry.ok) {
      return retry;
    }
    return {
      ok: false as const,
      error: "Could not approve this distribution. Please try again.",
    };
  }

  const data = await loadDatabaseState();
  return {
    ok: true as const,
    status: check.status,
    slip: check.slip,
    package: check.package,
    data,
  };
}

/** Rejects a prepared distribution: one statement, no stock change. */
export async function rejectDistributionDatabase(
  cnic: string,
  date: string,
  reviewedBy: string,
  reason: string,
) {
  await ensureDatabase();
  const saved = await loadDatabaseState();
  const check = rejectDistribution(saved, cnic, date, reviewedBy, reason);
  if (!check.ok) {
    return check;
  }

  const sql = getSql();
  const rows = await sql`
    UPDATE distributions
    SET status = 'rejected',
        reviewed_by = ${reviewedBy.trim()},
        reject_reason = ${reason.trim()}
    WHERE cnic = ${cnic}
      AND distribution_date = ${date}::date
      AND status = 'prepared'
    RETURNING id
  ` as Array<{ id: number }>;

  if (rows.length === 0) {
    const fresh = await loadDatabaseState();
    const retry = rejectDistribution(fresh, cnic, date, reviewedBy, reason);
    if (!retry.ok) {
      return retry;
    }
    return {
      ok: false as const,
      error: "Could not reject this distribution. Please try again.",
    };
  }

  const data = await loadDatabaseState();
  return { ok: true as const, status: check.status, data };
}
