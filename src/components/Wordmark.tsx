/** Text-only brand mark. High-contrast Bodoni lettering with hand-drawn Mithila linework integrated into the letterforms. */
export function Wordmark({ className = "", tone = "dark", size = "md" }: { className?: string; tone?: "dark" | "light"; size?: "sm" | "md" | "lg" | "xl" }) {
  const ink = tone === "light" ? "#F7F1E5" : "#211D19";
  const gold = "#C49336";
  const accent = tone === "light" ? "#E3B65B" : "#A52A24";
  const fs = { sm: "1.55rem", md: "clamp(1.7rem,2.4vw,2.15rem)", lg: "clamp(2.6rem,5vw,3.8rem)", xl: "clamp(3.6rem,9vw,7rem)" }[size];
  return (
    <span className={`wordmark relative inline-block whitespace-nowrap leading-none ${className}`} style={{ fontSize: fs, color: ink }} aria-label="Polo Art">
      <span aria-hidden="true" className="relative inline-flex items-baseline" style={{ fontFamily: "var(--font-wordmark)", fontWeight: 500, letterSpacing: "-0.02em" }}>
        <span className="relative">P
          <svg className="absolute" style={{ left: "-0.06em", top: "-0.1em", width: "0.5em", height: "0.5em", overflow: "visible" }} viewBox="0 0 20 20" fill="none"><path d="M2 18 C0 8 8 1 17 2" stroke={gold} strokeWidth="1.2" strokeLinecap="round" /><circle cx="17.5" cy="2.2" r="1.5" fill={accent} /></svg>
        </span>
        <span className="relative">o
          <svg className="absolute" style={{ left: "50%", top: "52%", width: "0.2em", height: "0.2em", transform: "translate(-50%,-50%)" }} viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.2" fill={accent} /></svg>
        </span>
        <span>l</span>
        <span>o</span>
        <span className="inline-block" style={{ width: "0.28em" }} />
        <span className="relative italic" style={{ fontWeight: 500 }}>A
          <svg className="absolute" style={{ left: "30%", top: "-0.16em", width: "0.34em", height: "0.2em", overflow: "visible" }} viewBox="0 0 14 8" fill="none"><path d="M1 7 L7 1 L13 7" stroke={gold} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /><circle cx="7" cy="0.6" r="0.9" fill={accent} /></svg>
        </span>
        <span className="italic">r</span>
        <span className="italic">t</span>
      </span>
      <svg aria-hidden="true" className="absolute" style={{ left: "-2%", bottom: "-0.2em", width: "104%", height: "0.22em", overflow: "visible" }} viewBox="0 0 200 12" preserveAspectRatio="none" fill="none">
        <path d="M0 6 Q12 0 25 6 T50 6 T75 6 T100 6 T125 6 T150 6 T175 6 T200 6" stroke={gold} strokeWidth="1" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx="100" cy="6" r="2.4" fill={accent} />
      </svg>
    </span>
  );
}
