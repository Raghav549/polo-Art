import type { Metadata } from "next";
import Link from "next/link";
import { runDiagnostics } from "@/lib/diagnostics";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deployment status",
  robots: { index: false, follow: false },
};

const TONE: Record<string, string> = {
  healthy: "bg-[#2F4536] text-ivory",
  catalogue_empty: "bg-[#8A6A2F] text-ivory",
  schema_missing: "bg-[#8A6A2F] text-ivory",
  database_unreachable: "bg-burgundy text-ivory",
  database_not_configured: "bg-burgundy text-ivory",
};

const Row = ({ label, value, ok }: { label: string; value: string; ok?: boolean }) => (
  <div className="flex items-start justify-between gap-6 border-b border-ink/10 py-3 text-[13px]">
    <span className="text-ink/60">{label}</span>
    <span className={`text-right ${ok === undefined ? "" : ok ? "text-[#2F4536]" : "text-burgundy"}`}>{value}</span>
  </div>
);

export default async function StatusPage() {
  const d = await runDiagnostics();
  const db = d.database;
  const time = new Date(d.checkedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="page-top wrap max-w-3xl pb-24">
      <span className="eyebrow plain">Deployment status</span>
      <h1 className="h-display h-xl mt-3">Is everything <em>in place?</em></h1>
      <p className="lead mt-4 max-w-xl">
        A live, credential-free self-check of this deployment: database connectivity, schema, environment variables and runtime.
        Nothing here reveals passwords, keys or full host names.
      </p>

      <div className={`mt-8 rounded-md px-6 py-5 ${TONE[d.verdict] || "bg-ink text-ivory"}`}>
        <div className="text-[11px] uppercase tracking-[0.28em] opacity-70">Checked {time} · {d.runtime.platform}{d.runtime.region ? ` · ${d.runtime.region}` : ""}</div>
        <div className="mt-2 font-serif text-2xl">{d.headline}</div>
        <div className="mt-1 text-[12px] opacity-80">verdict: {d.verdict}</div>
      </div>

      <section className="mt-10">
        <h2 className="h-display h-sm">Database</h2>
        <div className="mt-3">
          <Row label="Connection string" value={db.configured ? `set (from ${db.source})` : "not set"} ok={db.configured} />
          {db.configured && <Row label="Host" value={`${db.hostMasked || "unknown"}${db.isLocal ? " (local)" : " (remote)"}`} />}
          {db.configured && <Row label="Database" value={db.databaseName || "unknown"} />}
          <Row label="TLS" value={db.ssl ? "on" : "off"} />
          <Row label="Reachable" value={db.reachable ? `yes (${db.latencyMs} ms)` : "no"} ok={db.reachable} />
          {db.reachable && <Row label="Schema" value={db.missingTables.length ? `missing ${db.missingTables.length} table(s)` : `${db.checkedTables || 26} tables present`} ok={db.missingTables.length === 0} />}
          {db.counts && <Row label="Catalogue" value={`${db.counts.published_products} published · ${db.counts.products} total · ${db.counts.collections} collections · ${db.counts.artists} artists`} />}
          {db.counts && <Row label="Accounts" value={`${db.counts.users} user(s) · ${db.counts.owners} owner`} ok={db.counts.owners > 0} />}
          {db.error && <Row label="Last error" value={db.error.slice(0, 220)} ok={false} />}
        </div>
      </section>

      {d.hints.length > 0 && (
        <section className="mt-10">
          <h2 className="h-display h-sm">What to do</h2>
          <ul className="mt-3 space-y-2 text-[13px] leading-relaxed">
            {d.hints.map((h) => (
              <li key={h} className="flex gap-3"><span className="text-burgundy">—</span><span>{h}</span></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="h-display h-sm">Environment</h2>
        <div className="mt-3">
          {d.env.map((e) => (
            <Row key={e.key} label={`${e.label}${e.required ? " (required)" : ""}`} value={e.set ? "set" : e.required ? "missing" : "optional, not set"} ok={e.set ? true : e.required ? false : undefined} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="h-display h-sm">Runtime</h2>
        <div className="mt-3">
          <Row label="Node" value={d.runtime.node} />
          <Row label="Mode" value={d.runtime.env} />
          <Row label="Platform" value={`${d.runtime.platform}${d.runtime.serverless ? " (serverless)" : " (long-lived node)"}`} />
          {d.runtime.region && <Row label="Region" value={d.runtime.region} />}
          {d.runtime.deployment && <Row label="Deployment environment" value={d.runtime.deployment} />}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/status" className="btn btn-green">Run the check again</Link>
        <Link href="/" className="btn btn-ghost">Back to the gallery</Link>
        <a href="/api/health" className="btn btn-ghost">JSON health probe</a>
      </div>
      <p className="mt-6 text-[11px] leading-relaxed text-ink/50">
        Machine-readable equivalent: <code>/api/health</code>. This page is excluded from search engines.
      </p>
    </div>
  );
}
