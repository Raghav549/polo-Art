"use client";

/**
 * Last-resort boundary. An exception thrown by the root layout cannot be caught
 * by app/error.tsx, and without global-error Next.js emits a bare error document
 * (`__next_error__`) — which hosting platforms like Vercel replace with their own
 * "This page couldn't load" screen. This keeps a crash on brand and gives the
 * visitor a way out.
 *
 * Styles are inline because this component replaces the root layout and cannot
 * rely on globals.css being loaded.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const serif = 'ui-serif, "Instrument Serif", Georgia, "Times New Roman", serif';
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          background: "#F7F1E5",
          color: "#2B2118",
          fontFamily: 'ui-sans-serif, "Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
          padding: "32px",
        }}
      >
        <main style={{ maxWidth: 560, textAlign: "center" }}>
          <div style={{ fontFamily: serif, fontSize: 26, letterSpacing: "0.28em", textTransform: "uppercase" }}>Polo Art</div>
          <div style={{ height: 1, background: "#D9C9A8", margin: "22px auto", width: 120 }} />
          <p style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#8A7A65", margin: 0 }}>
            Something went wrong
          </p>
          <h1 style={{ fontFamily: serif, fontSize: 40, lineHeight: 1.1, margin: "14px 0 0", fontWeight: 400 }}>
            The brush <em>slipped.</em>
          </h1>
          <p style={{ color: "#5B4B3A", lineHeight: 1.6, marginTop: 16 }}>
            An unexpected problem stopped this page from rendering. Your bag and wishlist are stored on your device and are safe.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 28, flexWrap: "wrap" }}>
            <button
              onClick={reset}
              style={{
                background: "#2F4536",
                color: "#F7F1E5",
                border: 0,
                borderRadius: 999,
                padding: "13px 26px",
                fontSize: 12,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                border: "1px solid #2B2118",
                borderRadius: 999,
                padding: "13px 26px",
                fontSize: 12,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#2B2118",
                textDecoration: "none",
              }}
            >
              Back home
            </a>
          </div>
          {error.digest ? (
            <p style={{ fontSize: 11, color: "#9A8B77", marginTop: 26, letterSpacing: "0.08em" }}>Reference {error.digest}</p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
