/**
 * Startup hook.
 *
 * Seeding on every cold start used to block the first request of a serverless
 * function for the length of the whole demonstration catalogue insert, which is
 * exactly the kind of work that gets a request killed by a hosting timeout. The
 * seed is now:
 *   • skipped entirely when no database is configured,
 *   • non-blocking on serverless platforms (never delays a visitor's request),
 *   • transactional and advisory-locked, so two cold starts cannot insert the
 *     catalogue twice (see src/db/seed.ts).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { isDatabaseConfigured, pingDatabase } = await import("./db");
  if (!isDatabaseConfigured) {
    console.warn("[polo-art] No DATABASE_URL configured — skipping startup seed. Visit /status for details.");
    return;
  }

  const serverless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY || process.env.CF_PAGES);
  const globalState = globalThis as typeof globalThis & { __poloJobs?: boolean; __poloSeeded?: boolean };

  const seed = (async () => {
    if (globalState.__poloSeeded) return;
    if (!(await pingDatabase(0))) {
      console.warn("[polo-art] Database not reachable at startup — skipping seed. Visit /status for details.");
      return;
    }
    const { seedIfEmpty } = await import("./db/seed");
    await seedIfEmpty();
    globalState.__poloSeeded = true;
  })().catch((error) => {
    console.error("[polo-art] seed skipped:", error instanceof Error ? error.message : error);
  });

  if (!serverless) {
    // Long-lived Node server: finish seeding before serving, then run the
    // in-process maintenance job.
    await seed;
    if (!globalState.__poloJobs) {
      globalState.__poloJobs = true;
      setInterval(async () => {
        try {
          const { runMaintenance } = await import("./lib/orders");
          await runMaintenance();
        } catch {
          /* database not ready — the next tick retries */
        }
      }, 60_000).unref?.();
    }
  } else {
    // Serverless: let the request through immediately; the seed completes in the
    // background of this instance and is retried by the next cold start if the
    // instance is frozen first.
    void seed;
  }
}
