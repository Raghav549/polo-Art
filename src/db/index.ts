import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseTarget, isServerless } from "@/lib/env";

/**
 * Database bootstrap.
 *
 * Three production failure modes are handled here, because each of them used to
 * surface as an opaque 500 ("This page couldn't load" on Vercel):
 *
 * 1. No URL configured — `new Pool({ connectionString: undefined })` silently
 *    falls back to localhost:5432, so every query timed out. We now fail fast
 *    with an explanatory error instead.
 * 2. An idle `pg` client emitting `error` (network reset, pooler idle-kill,
 *    Neon auto-suspend) with no listener attached: an unhandled `error` event on
 *    an EventEmitter terminates the Node process, which on a serverless platform
 *    is reported as a generic server error. A listener is attached below.
 * 3. Unreachable hosts that hang until the function times out. Connection,
 *    statement and query timeouts are all bounded.
 */

export const databaseTargetInfo = databaseTarget();
export const databaseUrl = databaseTargetInfo.url;
export const isDatabaseConfigured = Boolean(databaseUrl);
/** Name of the env var the URL came from — safe to log, never the value. */
export const databaseUrlSource = databaseTargetInfo.source ?? null;
/** Host/database/ssl, credential-free. */
export const databaseFacts = {
  host: databaseTargetInfo.host ?? null,
  database: databaseTargetInfo.database ?? null,
  isLocal: databaseTargetInfo.isLocal,
  ssl: databaseTargetInfo.ssl ? true : /[?&]sslmode=/i.test(databaseUrl || "") ? true : false,
};

const numberFromEnv = (key: string, fallback: number) => {
  const n = Number(process.env[key]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __poloDbState?: { lastOkAt: number; lastErrorAt: number; lastError: string | null; lastPingAt: number; lastPingOk: boolean };
};

const state = (globalForDb.__poloDbState ??= { lastOkAt: 0, lastErrorAt: 0, lastError: null, lastPingAt: 0, lastPingOk: false });

export function databaseNotConfiguredError() {
  return new Error(
    "DATABASE_URL is not configured. Set DATABASE_URL (or POSTGRES_URL / POSTGRES_URL_NON_POOLING) to a reachable PostgreSQL connection string and redeploy. See /status.",
  );
}

function createPool(connectionString: string): Pool {
  const pool = new Pool({
    connectionString,
    // Undefined lets node-postgres honour `sslmode` inside the URL.
    ssl: databaseTargetInfo.ssl,
    // Serverless: one connection per instance keeps managed databases happy.
    max: numberFromEnv("PG_POOL_MAX", isServerless() ? 1 : 10),
    idleTimeoutMillis: numberFromEnv("PG_IDLE_TIMEOUT_MS", 10_000),
    connectionTimeoutMillis: numberFromEnv("PG_CONNECT_TIMEOUT_MS", 5_000),
    statement_timeout: numberFromEnv("PG_STATEMENT_TIMEOUT_MS", 20_000),
    query_timeout: numberFromEnv("PG_QUERY_TIMEOUT_MS", 20_000),
    application_name: "polo-art",
    allowExitOnIdle: isServerless(),
  });

  // Without this listener a dropped idle connection crashes the whole process.
  pool.on("error", (error) => {
    state.lastErrorAt = Date.now();
    state.lastError = error instanceof Error ? error.message : String(error);
    console.error("[db] idle client error (connection will be discarded):", state.lastError);
  });

  return pool;
}

/**
 * When nothing is configured we still expose a Pool object (never connected) so
 * the module surface stays stable; `db` refuses to run queries instead.
 */
export const pool: Pool = isDatabaseConfigured
  ? (globalForDb.__arenaNextJsPostgresqlPool ??= createPool(databaseUrl as string))
  : createPool("postgresql://127.0.0.1:1/polo_art_database_url_missing");

const unconfiguredDb = new Proxy({} as NodePgDatabase, {
  get(_target, property) {
    if (property === "then" || property === Symbol.toStringTag || property === "toString") return undefined;
    throw databaseNotConfiguredError();
  },
});

export const db: NodePgDatabase = isDatabaseConfigured ? drizzle(pool) : unconfiguredDb;

export type DbRuntimeState = {
  configured: boolean;
  /** True when the most recent database interaction succeeded. */
  ok: boolean;
  lastOkAt: number | null;
  lastErrorAt: number | null;
  lastError: string | null;
};

export function noteDatabaseSuccess() {
  state.lastOkAt = Date.now();
}

export function noteDatabaseFailure(error: unknown) {
  state.lastErrorAt = Date.now();
  state.lastError = error instanceof Error ? error.message : String(error);
}

export function dbRuntimeState(): DbRuntimeState {
  const configured = isDatabaseConfigured;
  return {
    configured,
    ok: configured && state.lastOkAt >= state.lastErrorAt,
    lastOkAt: state.lastOkAt || null,
    lastErrorAt: state.lastErrorAt || null,
    lastError: state.lastError,
  };
}

const PING_TIMEOUT_MS = numberFromEnv("PG_PING_TIMEOUT_MS", isServerless() ? 3_000 : 4_000);

/**
 * Cheap liveness probe, cached per instance so the root layout can call it on
 * every request without adding a round-trip each time.
 */
export async function pingDatabase(ttlMs = numberFromEnv("PG_PING_TTL_MS", 10_000)): Promise<boolean> {
  if (!isDatabaseConfigured) return false;
  const now = Date.now();
  if (state.lastPingAt && now - state.lastPingAt < ttlMs) return state.lastPingOk;

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const ok = await Promise.race<boolean>([
      pool.query("select 1").then(() => true),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), PING_TIMEOUT_MS);
        timer.unref?.();
      }),
    ]);
    state.lastPingAt = Date.now();
    state.lastPingOk = ok;
    if (ok) noteDatabaseSuccess();
    else noteDatabaseFailure(new Error("Database ping timed out."));
    return ok;
  } catch (error) {
    state.lastPingAt = Date.now();
    state.lastPingOk = false;
    noteDatabaseFailure(error);
    console.error("[db] ping failed:", error instanceof Error ? error.message : error);
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Circuit breaker for request-time reads. After a failed liveness probe we skip
 * further queries for a short window instead of letting every component wait
 * for its own connect timeout — an outage should degrade in milliseconds, not
 * hang a page until the platform kills it. The probe keeps running, so recovery
 * is picked up within one probe interval.
 */
export function databaseRecentlyUnavailable(ttlMs = numberFromEnv("PG_CIRCUIT_TTL_MS", 30_000)): boolean {
  if (!isDatabaseConfigured) return true;
  if (!state.lastPingAt) return false;
  return !state.lastPingOk && Date.now() - state.lastPingAt < ttlMs;
}

/**
 * True when the storefront can actually serve a catalogue page: the database
 * answers *and* the schema exists. A reachable-but-empty database (fresh deploy
 * before `db:push`) is reported as "not ready" rather than rendering an empty
 * shop. The schema answer is cached for a minute per instance.
 */
const schemaCache = { at: 0, ok: false };

export async function isDatabaseReachable(): Promise<boolean> {
  if (!(await pingDatabase())) return false;
  const now = Date.now();
  if (schemaCache.at && now - schemaCache.at < numberFromEnv("PG_SCHEMA_TTL_MS", 60_000)) return schemaCache.ok;
  try {
    const result = await pool.query<{ present: boolean }>(
      "select (to_regclass('public.products') is not null and to_regclass('public.settings') is not null) as present",
    );
    schemaCache.at = Date.now();
    schemaCache.ok = Boolean(result.rows[0]?.present);
    if (!schemaCache.ok) console.warn("[db] schema is not initialised — run npm run db:push");
    return schemaCache.ok;
  } catch (error) {
    schemaCache.at = Date.now();
    schemaCache.ok = false;
    noteDatabaseFailure(error);
    return false;
  }
}
