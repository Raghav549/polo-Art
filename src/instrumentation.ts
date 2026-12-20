export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { seedIfEmpty } = await import("./db/seed");
    await seedIfEmpty();
  } catch (e) {
    console.error("[polo-art] seed skipped:", (e as Error).message);
  }
  // Background jobs (single instance). On serverless hosts call /api/cron/maintenance from a scheduler instead.
  const g = globalThis as typeof globalThis & { __poloJobs?: boolean };
  if (!g.__poloJobs) {
    g.__poloJobs = true;
    setInterval(async () => {
      try {
        const { runMaintenance } = await import("./lib/orders");
        await runMaintenance();
      } catch { /* DB not ready */ }
    }, 60_000).unref?.();
  }
}
