import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Vercel Postgres/Neon integrations have used several names for the same URL.
// Accept the common aliases so a valid Vercel connection string is not silently ignored.
export const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING;

export const isDatabaseConfigured = Boolean(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    // Keep serverless cold-starts from opening a default pool of ten connections each.
    max: Number(process.env.PG_POOL_MAX || (process.env.VERCEL ? 1 : 10)),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
