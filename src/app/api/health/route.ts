import { db, isDatabaseConfigured } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured) {
    return Response.json(
      { ok: false, checks: { database: "not_configured" }, hint: "Set DATABASE_URL (or POSTGRES_URL) in the deployment environment." },
      { status: 503 },
    );
  }

  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, checks: { database: "connected" } });
  } catch (error) {
    // Deliberately avoid returning driver error details; they can contain host/user information.
    console.error("[health] Database connectivity check failed:", error);
    return Response.json(
      { ok: false, checks: { database: "unavailable" }, hint: "Check the database URL, network access, and database availability." },
      { status: 503 },
    );
  }
}
