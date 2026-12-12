import {
  addStockDatabase,
  distributeDatabase,
  getMonthlyReportDatabase,
  importDatabaseState,
  loadDatabaseState,
  registerFamilyDatabase,
} from "../../../lib/database";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await loadDatabaseState();
    return Response.json({ ok: true, data });
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Database is unavailable.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === "import") {
      const data = await importDatabaseState(body.data);
      return Response.json({ ok: true, data });
    }

    if (body.action === "family") {
      const result = await registerFamilyDatabase(body.input);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ok: true, status: result.status, data });
    }

    if (body.action === "stock") {
      const result = await addStockDatabase(body.item, body.quantity);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ok: true, data });
    }

    if (body.action === "distribute") {
      const result = await distributeDatabase(body.cnic, body.date);
      if (!result.ok) {
        return Response.json(result, { status: 400 });
      }
      const data = await loadDatabaseState();
      return Response.json({ ...result, data });
    }

    if (body.action === "report") {
      const report = await getMonthlyReportDatabase(body.month);
      return Response.json({ ok: true, report });
    }

    return Response.json(
      { ok: false, error: "Unsupported database action." },
      { status: 400 },
    );
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Database operation failed.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
