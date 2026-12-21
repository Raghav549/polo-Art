import "server-only";
import { sql } from "drizzle-orm";
import { db, databaseFacts, databaseUrlSource, dbRuntimeState, isDatabaseConfigured, pingDatabase, pool } from "@/db";
import { runtimeFacts } from "@/lib/env";

/**
 * Deployment self-check. Everything here is credential-free: hosts are masked,
 * nothing from the connection string beyond the database name is exposed.
 */

const TABLES = [
  "users", "sessions", "addresses", "artists", "collections", "products", "product_collections",
  "user_state", "orders", "order_items", "order_events", "payment_events", "reviews", "review_votes",
  "coupons", "gift_cards", "commissions", "messages", "newsletter", "settings", "posts", "gallery",
  "notifications", "searches", "email_log", "audit_logs",
] as const;

export type EnvCheck = { key: string; label: string; set: boolean; required: boolean; hint: string };

export type Diagnostics = {
  checkedAt: string;
  verdict: "healthy" | "database_not_configured" | "database_unreachable" | "schema_missing" | "catalogue_empty";
  headline: string;
  database: {
    configured: boolean;
    source: string | null;
    hostMasked: string | null;
    host: string | null;
    databaseName: string | null;
    isLocal: boolean;
    ssl: boolean;
    reachable: boolean;
    latencyMs: number | null;
    error: string | null;
    missingTables: string[];
    checkedTables: number;
    counts: Record<string, number> | null;
  };
  env: EnvCheck[];
  runtime: ReturnType<typeof runtimeFacts>;
  hints: string[];
  lastError: string | null;
};

function maskHost(host: string | null) {
  if (!host) return null;
  const keep = host.length > 12 ? 4 : 0;
  if (!keep) return `${host.slice(0, 2)}***`;
  return `${host.slice(0, keep)}***${host.slice(-Math.min(8, host.length - keep))}`;
}

export function environmentChecks(): EnvCheck[] {
  const has = (...keys: string[]) => keys.some((k) => Boolean(process.env[k]?.trim()));
  return [
    { key: "DATABASE_URL", label: "Database URL", set: has("DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL_NON_POOLING", "POSTGRES_DATABASE_URL", "NEON_DATABASE_URL"), required: true, hint: "PostgreSQL connection string. Without it no page can be served." },
    { key: "ADMIN_PASSWORD", label: "Initial admin password", set: has("ADMIN_PASSWORD"), required: false, hint: "Used once, to create the owner account when none exists. Required for the first production start." },
    { key: "ADMIN_EMAIL", label: "Admin email", set: has("ADMIN_EMAIL"), required: false, hint: "Email address of the owner account created on first start." },
    { key: "NEXT_PUBLIC_SITE_URL", label: "Public site URL", set: has("NEXT_PUBLIC_SITE_URL"), required: false, hint: "Canonical URLs, sitemap and emails. Falls back to the Vercel deployment domain." },
    { key: "COOKIE_SECURE", label: "Secure cookies", set: (process.env.COOKIE_SECURE || "").toLowerCase() === "true", required: false, hint: "Set to true when the site is served over HTTPS, or sign-in cookies are dropped by the browser." },
    { key: "RAZORPAY_KEY_ID", label: "Razorpay keys", set: has("RAZORPAY_KEY_ID") && has("RAZORPAY_KEY_SECRET"), required: false, hint: "Optional. Without them online payment is disabled and cash on delivery stays available." },
    { key: "RESEND_API_KEY", label: "Transactional email", set: has("RESEND_API_KEY"), required: false, hint: "Optional. Without it emails are written to the email_log table instead of being sent." },
    { key: "CRON_SECRET", label: "Cron secret", set: has("CRON_SECRET"), required: false, hint: "Lets a scheduler call /api/cron/maintenance to expire stock reservations." },
    { key: "UPLOAD_DIR", label: "Upload directory", set: has("UPLOAD_DIR"), required: false, hint: "Must be persistent storage. Serverless filesystems are read-only and reset between requests." },
  ];
}

async function probe(): Promise<Pick<Diagnostics["database"], "reachable" | "latencyMs" | "error" | "missingTables" | "checkedTables" | "counts">> {
  const started = Date.now();
  try {
    // Bounded probe: an unreachable host must not hold this page for the full
    // TCP timeout.
    if (!(await pingDatabase(0))) throw new Error("Connection attempt timed out.");
    const latencyMs = Date.now() - started;
    const list = TABLES.map((t) => `'${t}'`).join(", ");
    const found = await db.execute<{ name: string; present: boolean }>(
      sql.raw(`select n as name, to_regclass('public.' || n) is not null as present from unnest(array[${list}]) as n`),
    );
    const missingTables = found.rows.filter((r) => !r.present).map((r) => r.name);
    let counts: Record<string, number> | null = null;
    if (missingTables.length === 0) {
      const c = await db.execute<{ key: string; n: number }>(sql.raw(`
        select 'products' as key, count(*)::int as n from products
        union all select 'published_products', count(*)::int from products where status = 'published'
        union all select 'artists', count(*)::int from artists
        union all select 'collections', count(*)::int from collections
        union all select 'posts', count(*)::int from posts
        union all select 'users', count(*)::int from users
        union all select 'owners', count(*)::int from users where role = 'owner'
        union all select 'settings', count(*)::int from settings
      `));
      counts = Object.fromEntries(c.rows.map((row) => [row.key, Number(row.n)]));
    }
    return { reachable: true, latencyMs, error: null, missingTables, checkedTables: TABLES.length, counts };
  } catch (error) {
    return {
      reachable: false,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : String(error),
      missingTables: [],
      checkedTables: TABLES.length,
      counts: null,
    };
  }
}

export async function runDiagnostics(): Promise<Diagnostics> {
  const env = environmentChecks();
  const runtime = runtimeFacts();
  const result = isDatabaseConfigured
    ? await probe()
    : { reachable: false, latencyMs: null, error: "DATABASE_URL is not set.", missingTables: [], checkedTables: TABLES.length, counts: null as Record<string, number> | null };

  const database = {
    configured: isDatabaseConfigured,
    source: databaseUrlSource,
    hostMasked: maskHost(databaseFacts.host),
    host: databaseFacts.host,
    databaseName: databaseFacts.database,
    isLocal: databaseFacts.isLocal,
    ssl: databaseFacts.ssl,
    ...result,
  };

  const hints: string[] = [];
  let verdict: Diagnostics["verdict"];
  let headline: string;

  if (!database.configured) {
    verdict = "database_not_configured";
    headline = "No database URL is configured";
    hints.push(
      "Add DATABASE_URL (or POSTGRES_URL) to this environment and redeploy. Preview and Production environments have separate variables.",
      "On Vercel: Project → Settings → Environment Variables → DATABASE_URL, tick Production (and Preview), then redeploy — changing a variable does not rebuild an existing deployment.",
    );
  } else if (!database.reachable) {
    verdict = "database_unreachable";
    headline = "The database is configured but not answering";
    hints.push(
      "Confirm the database is running and awake (free-tier databases suspend when idle).",
      "Check that the host and password in the URL are current, and that the database allows connections from your deployment region.",
      "If the provider requires TLS, keep ?sslmode=require in the URL (or set DATABASE_SSL=require).",
    );
  } else if (database.missingTables.length > 0) {
    verdict = "schema_missing";
    headline = "The connection works, but the schema is incomplete";
    hints.push(
      "Run `npm run db:push` against this database (the Vercel build does it automatically when DATABASE_URL is available at build time).",
      `Missing tables: ${database.missingTables.join(", ")}.`,
    );
  } else if ((database.counts?.published_products ?? 0) === 0) {
    verdict = "catalogue_empty";
    headline = "The database is healthy but the catalogue is empty";
    hints.push(
      "The demonstration catalogue is inserted on first start. If ADMIN_PASSWORD was not set, the owner account was skipped.",
      "Set ADMIN_PASSWORD (and ADMIN_EMAIL), redeploy, or run `npx tsx src/db/seed.ts` against the production database.",
    );
  } else {
    verdict = "healthy";
    headline = "Everything the storefront needs is in place";
  }

  if (env.find((e) => e.key === "COOKIE_SECURE" && !e.set)) {
    hints.push("COOKIE_SECURE is not \"true\". On an HTTPS deployment, sessions will not persist without it.");
  }
  if (verdict === "healthy" && runtime.serverless) {
    hints.push("Serverless filesystem is ephemeral: uploaded images need external storage, and /api/cron/maintenance should be scheduled every minute.");
  }

  const state = dbRuntimeState();
  return {
    checkedAt: new Date().toISOString(),
    verdict,
    headline,
    database,
    env,
    runtime,
    hints,
    lastError: state.lastError,
  };
}
