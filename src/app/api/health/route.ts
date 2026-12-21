import { runDiagnostics } from "@/lib/diagnostics";

export const dynamic = "force-dynamic";

/**
 * Health probe for uptime monitors and for humans who open it in a browser.
 * JSON by default; add ?format=html (or open it in a browser) for a readable
 * summary. No credentials, no host names.
 */
export async function GET(request: Request) {
  const d = await runDiagnostics();
  const ok = d.verdict === "healthy" || d.verdict === "catalogue_empty";
  const status = ok ? 200 : 503;

  const url = new URL(request.url);
  const wantsHtml = url.searchParams.get("format") === "html" || (request.headers.get("accept") || "").includes("text/html");

  if (wantsHtml) {
    const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
    const rows = [
      ["verdict", d.verdict],
      ["database configured", d.database.configured ? `yes (${d.database.source})` : "no"],
      ["database reachable", d.database.reachable ? `yes (${d.database.latencyMs} ms)` : "no"],
      ["missing tables", d.database.missingTables.length ? d.database.missingTables.join(", ") : "none"],
      ["schema checked", `${d.database.checkedTables} tables`],
      ["catalogue", d.database.counts ? `${d.database.counts.published_products} published of ${d.database.counts.products}` : "unavailable"],
      ["last error", d.database.error || d.lastError || "none"],
      ["checked at", d.checkedAt],
    ];
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Polo Art · health · ${esc(d.verdict)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<style>body{font:15px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:#F7F1E5;color:#2B2118;margin:0;padding:40px 20px}
main{max-width:720px;margin:0 auto}h1{font:400 30px/1.2 ui-serif,Georgia,serif;margin:0 0 6px}
.badge{display:inline-block;padding:6px 14px;border-radius:999px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;background:${ok ? "#2F4536" : "#7B2D26"};color:#F7F1E5}
table{border-collapse:collapse;width:100%;margin-top:24px}td{border-bottom:1px solid #E2D6BE;padding:10px 0;vertical-align:top}
td:first-child{color:#6B5F52;width:40%}code{background:#EFE6D4;padding:2px 6px;border-radius:4px}
a{color:#A52A24}</style></head>
<body><main><span class="badge">${ok ? "healthy" : "needs attention"}</span><h1>${esc(d.headline)}</h1>
<p>Machine-readable: <a href="/api/health">JSON</a> · Human status page: <a href="/status">/status</a></p>
<table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td><code>${esc(String(v))}</code></td></tr>`).join("")}</table>
${d.hints.length ? `<h2>Next steps</h2><ul>${d.hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
</main></body></html>`;
    return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  }

  return Response.json(
    {
      ok,
      verdict: d.verdict,
      checks: {
        database: !d.database.configured ? "not_configured" : d.database.reachable ? "connected" : "unavailable",
        schema: d.database.missingTables.length ? "incomplete" : d.database.reachable ? "ok" : "unknown",
        catalogue: (d.database.counts?.published_products ?? 0) > 0 ? "populated" : "empty",
      },
      database: {
        configured: d.database.configured,
        source: d.database.source,
        reachable: d.database.reachable,
        latencyMs: d.database.latencyMs,
        missingTables: d.database.missingTables,
        counts: d.database.counts,
      },
      runtime: d.runtime,
      hints: d.hints,
      checkedAt: d.checkedAt,
    },
    { status, headers: { "cache-control": "no-store" } },
  );
}
