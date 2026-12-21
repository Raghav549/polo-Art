/**
 * Environment helpers shared by the runtime, the seed script and drizzle.config.ts.
 *
 * Deliberately free of `server-only` so that plain Node scripts (drizzle-kit,
 * tsx) can import it. Nothing here prints or exports a credential: diagnostics
 * only ever expose the host, the database name and whether TLS is on.
 */

/** Values pasted into a hosting dashboard often carry quotes, spaces or a stray newline. */
export function cleanEnvValue(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  let v = String(value).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1).trim();
  v = v.replace(/\\n/g, "").replace(/[\r\n\t]/g, "").trim();
  if (!v || v === "undefined" || v === "null") return undefined;
  return v;
}

/**
 * Every name a PostgreSQL URL may arrive under. `DATABASE_URL` wins; the
 * `POSTGRES_*` aliases cover Vercel/Neon/Supabase marketplace integrations,
 * which inject their own names.
 */
export const DATABASE_URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_DATABASE_URL",
  "NEON_DATABASE_URL",
] as const;

export type DatabaseTarget = {
  /** Normalised connection string, or undefined when nothing is configured. */
  url?: string;
  /** The environment variable the URL came from (safe to log). */
  source?: string;
  /** Parsed host, e.g. `ep-cool-123.eu-central-1.aws.neon.tech` (no credentials). */
  host?: string;
  /** Database name from the path (no credentials). */
  database?: string;
  /** True for localhost / private network addresses. */
  isLocal: boolean;
  /** `undefined` means "let node-postgres decide" (e.g. sslmode in the URL). */
  ssl?: { rejectUnauthorized: boolean } | undefined;
};

function hostIsLocal(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || h === "localhost" || h.endsWith(".local") || h === "::1" || h === "0.0.0.0") return true;
  if (/^127\./.test(h)) return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h.startsWith("/")) return true; // unix socket
  return false;
}

function sslFor(url: string, host: string): { rejectUnauthorized: boolean } | undefined {
  const request = (cleanEnvValue(process.env.DATABASE_SSL) || cleanEnvValue(process.env.PGSSLMODE) || "").toLowerCase();
  if (["disable", "off", "false", "0", "no"].includes(request)) return undefined;
  // An explicit sslmode in the URL is already understood by node-postgres.
  if (/[?&]sslmode=/i.test(url)) return undefined;
  if (hostIsLocal(host)) return undefined;
  // Managed providers (Neon, Supabase, Railway, RDS, Vercel Postgres) serve a
  // TLS endpoint. Their certificates are issued for the provider hostname, so
  // verification is on by default and can be relaxed with PGSSL_STRICT=false.
  const strict = (cleanEnvValue(process.env.PGSSL_STRICT) || "").toLowerCase();
  return { rejectUnauthorized: strict === "true" || strict === "1" };
}

/** Normalises a PostgreSQL URL and extracts display-safe connection facts. */
export function inspectDatabaseUrl(raw: string | undefined, source?: string): DatabaseTarget {
  const value = cleanEnvValue(raw);
  if (!value) return { isLocal: false };
  let url = value;
  if (!/^postgres(ql)?:\/\//i.test(url)) {
    // Accept a bare `host:port/db` or `host/db` string instead of failing deep inside pg.
    if (/^[a-z0-9.\-]+(:\d+)?(\/|$)/i.test(url)) url = `postgresql://${url}`;
  }
  try {
    const parsed = new URL(url);
    const host = parsed.hostname || "localhost";
    const database = parsed.pathname.replace(/^\//, "") || undefined;
    return { url, source, host, database, isLocal: hostIsLocal(host), ssl: sslFor(url, host) };
  } catch {
    // pg reports a malformed string more precisely than we can; keep the value.
    return { url, source, isLocal: false };
  }
}

/** The first configured PostgreSQL URL, with the name of the variable it came from. */
export function databaseTarget(): DatabaseTarget {
  for (const key of DATABASE_URL_KEYS) {
    const value = cleanEnvValue(process.env[key]);
    if (value) return inspectDatabaseUrl(value, key);
  }
  return { isLocal: false };
}

/** Serverless platforms give each request a short, frozen-friendly budget. */
export function isServerless(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.CF_PAGES ||
      process.env.DENO_DEPLOYMENT_ID,
  );
}

/** Region/deployment facts that are safe to display on the status page. */
export function runtimeFacts() {
  return {
    node: process.version,
    env: process.env.NODE_ENV || "development",
    serverless: isServerless(),
    platform: process.env.VERCEL ? "vercel" : process.env.NETLIFY ? "netlify" : "node",
    region: process.env.VERCEL_REGION || process.env.AWS_REGION || null,
    deployment: process.env.VERCEL_ENV || null,
  };
}
