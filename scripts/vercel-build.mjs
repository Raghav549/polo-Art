#!/usr/bin/env node
/**
 * Vercel build entry point (`npm run vercel-build`).
 *
 * Why this exists: the previous build command was `npm run db:push && next
 * build`. Any hiccup in the schema push — a missing DATABASE_URL in the build
 * environment, a suspended database, a provider that refuses non-interactive
 * DDL — aborted the whole deployment, so a project could never recover from a
 * configuration mistake. Worse, when the push "succeeded" against an empty
 * database and the runtime could not reach it, every page 500'd with an opaque
 * platform error.
 *
 * New behaviour:
 *   1. The schema is pushed when a database URL is visible to the build.
 *   2. A failure is reported loudly but does not cancel the build: the site
 *      deploys, serves a branded status screen, and /status explains the fix.
 *   3. `next build` always runs, so a deployment always reflects the commit.
 */
import { spawnSync } from "node:child_process";

const URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_DATABASE_URL",
  "NEON_DATABASE_URL",
];

const databaseUrl = URL_KEYS.map((key) => (process.env[key] || "").trim().replace(/^["']|["']$/g, "")).find(Boolean);

const banner = (line) => {
  const rule = "─".repeat(Math.max(58, line.length + 4));
  console.log(`\n${rule}\n  ${line}\n${rule}\n`);
};

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  return result.status ?? 1;
};

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

if (!databaseUrl) {
  banner("DATABASE_URL is not set for this build — skipping the schema sync.");
  console.log(
    [
      "The application will still build and deploy, but pages that read the",
      "catalogue cannot be served until a database is configured.",
      "",
      "Fix: Project → Settings → Environment Variables → add DATABASE_URL",
      "for the Production (and Preview) environment, then redeploy.",
      "After deploying, open /status for a full diagnosis.",
      "",
    ].join("\n"),
  );
} else {
  const pushArgs = ["--no-install", "drizzle-kit", "push"];
  if (process.env.DRIZZLE_PUSH_FORCE === "1") pushArgs.push("--force");
  console.log("[vercel-build] syncing the Drizzle schema…");
  const pushStatus = run(npx, pushArgs);
  if (pushStatus !== 0) {
    banner("Schema sync failed — continuing with the build.");
    console.log(
      [
        "The deployment will be created, but the database may be missing tables.",
        "Common causes: the database is asleep, the URL is wrong, the password",
        "changed, TLS is required but not enabled, or the provider blocks DDL",
        "from build containers. Open /status after deploying to see which.",
        "",
        "To apply the schema later from your machine:",
        "  DATABASE_URL='postgresql://…' npm run db:push",
        "",
      ].join("\n"),
    );
  } else {
    console.log("[vercel-build] schema is up to date.");
  }
}

console.log("[vercel-build] building Next.js…");
const buildStatus = run(npm, ["run", "build"]);
process.exit(buildStatus === 0 ? 0 : 1);
