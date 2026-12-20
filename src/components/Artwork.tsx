import type { ReactNode } from "react";

export type Pal = { bg: string; a: string; b: string; c: string; d: string; ink: string; dark?: boolean };

export const PALETTES: Record<string, Pal> = {
  vermilion: { bg: "#F2E8D6", a: "#A52A24", b: "#C49336", c: "#124F42", d: "#681B20", ink: "#211D19" },
  indigo: { bg: "#233B53", a: "#F2E8D6", b: "#C49336", c: "#A52A24", d: "#B85C3D", ink: "#F7F1E5", dark: true },
  mustard: { bg: "#D8A94A", a: "#681B20", b: "#F2E8D6", c: "#124F42", d: "#A52A24", ink: "#211D19" },
  forest: { bg: "#124F42", a: "#F2E8D6", b: "#C49336", c: "#B85C3D", d: "#A52A24", ink: "#F7F1E5", dark: true },
  terracotta: { bg: "#C9774F", a: "#F7F1E5", b: "#E3B65B", c: "#233B53", d: "#681B20", ink: "#211D19" },
  burgundy: { bg: "#681B20", a: "#C49336", b: "#F2E8D6", c: "#124F42", d: "#B85C3D", ink: "#F7F1E5", dark: true },
  paper: { bg: "#F7F1E5", a: "#211D19", b: "#A52A24", c: "#211D19", d: "#C49336", ink: "#211D19" },
};
export const PALETTE_NAMES = Object.keys(PALETTES);
export const MOTIFS = ["fish", "peacock", "lotus", "sun", "tree", "elephant", "krishna", "ram", "wedding", "village", "sunmoon", "kohbar", "abstract", "diya", "flora"];

const SW = 2;

function Fish({ p, x, y, rot = 0, s = 1, flip = false }: { p: Pal; x: number; y: number; rot?: number; s?: number; flip?: boolean }) {
  const scales: ReactNode[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) scales.push(<path key={`${r}${c}`} d={`M${-34 + c * 16 + (r % 2) * 8} ${-14 + r * 14} a8 8 0 0 0 16 0`} fill="none" stroke={p.ink} strokeWidth={1.4} />);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`} stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      <path d="M-20 -30 Q4 -64 30 -30Z" fill={p.c} />
      <path d="M-20 30 Q0 54 20 30Z" fill={p.c} />
      <path d="M62 0 L106 -36 Q92 0 106 36Z" fill={p.b} />
      <path d="M72 0 L98 -22 M72 0 L98 22 M72 0 L100 0" fill="none" strokeWidth={1.2} />
      <path d="M-64 0 C-34 -44 34 -44 62 0 C34 44 -34 44 -64 0Z" fill={p.a} />
      {scales}
      <circle cx={-42} cy={-4} r={10} fill={p.bg} />
      <circle cx={-42} cy={-4} r={4} fill={p.ink} />
    </g>
  );
}

function Lotus({ p, s = 1, x = 0, y = 0 }: { p: Pal; s?: number; x?: number; y?: number }) {
  const petal = "M0 90 C-26 50 -28 0 0 -44 C28 0 26 50 0 90Z";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      {[-72, -48, 48, 72].map((a, i) => <g key={a} transform={`rotate(${a} 0 90)`}><path d={petal} fill={i % 2 ? p.b : p.a} /><path d="M0 90 L0 -20" fill="none" strokeWidth={1.2} /></g>)}
      {[-24, 24].map((a) => <g key={a} transform={`rotate(${a} 0 90)`}><path d={petal} fill={p.d} /><path d="M0 80 L0 -26" fill="none" strokeWidth={1.2} /></g>)}
      <g transform="scale(.82) translate(0 20)"><path d={petal} fill={p.b} /><path d="M0 90 L0 -20" fill="none" strokeWidth={1.2} /></g>
      <ellipse cx={-78} cy={112} rx={52} ry={16} fill={p.c} /><ellipse cx={78} cy={112} rx={52} ry={16} fill={p.c} />
      <path d="M-120 112 L-40 112 M40 112 L120 112" strokeWidth={1.2} />
      <path d="M-130 138 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0" fill="none" />
      {[-1, 1].map((d) => <g key={d}><path d={`M${d * 6} 130 Q${d * 60} 70 ${d * 100} 36`} fill="none" strokeWidth={3} stroke={p.c} /><path d={`M${d * 100} 36 c-14 -14 -8 -34 0 -46 c8 12 14 32 0 46Z`} fill={p.a} /></g>)}
    </g>
  );
}

function FishPair({ p }: { p: Pal }) {
  const waves = [-120, -100, 100, 120].map((y, i) => <path key={i} d={`M-150 ${y} q15 -10 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`} fill="none" stroke={p.ink} strokeWidth={1.6} />);
  return <g>{waves}<Fish p={p} x={-16} y={-52} s={1.05} /><Fish p={{ ...p, a: p.d, c: p.a }} x={16} y={52} s={1.05} flip /><circle cx={-110} cy={52} r={5} fill={p.b} stroke={p.ink} /><circle cx={112} cy={-52} r={5} fill={p.b} stroke={p.ink} /></g>;
}

function Peacock({ p }: { p: Pal }) {
  const feathers: ReactNode[] = [];
  for (let i = -5; i <= 5; i++) {
    const a = i * 15;
    feathers.push(
      <g key={i} transform={`rotate(${a} 0 84)`}>
        <path d="M0 84 C-30 34 -34 -56 0 -112 C34 -56 30 34 0 84Z" fill={i % 2 ? p.c : p.a} stroke={p.ink} strokeWidth={SW} />
        <path d="M0 84 L0 -60" stroke={p.ink} strokeWidth={1.2} />
        <ellipse cx={0} cy={-68} rx={13} ry={20} fill={p.b} stroke={p.ink} strokeWidth={1.6} />
        <ellipse cx={0} cy={-68} rx={7} ry={11} fill={i % 2 ? p.a : p.c} stroke={p.ink} strokeWidth={1.2} />
        <circle cx={0} cy={-70} r={3} fill={p.ink} />
      </g>,
    );
  }
  return (
    <g>
      {feathers}
      <path d="M-30 150 C-38 100 -16 74 0 62 C16 74 38 100 30 150Z" fill={p.d} stroke={p.ink} strokeWidth={SW} />
      {[0, 1, 2, 3].map((r) => <path key={r} d={`M${-18 + r * 2} ${100 + r * 12} q18 12 ${36 - r * 4} 0`} fill="none" stroke={p.b} strokeWidth={2} />)}
      <path d="M-9 70 C-12 40 -8 20 0 10 C8 20 12 40 9 70Z" fill={p.c} stroke={p.ink} strokeWidth={SW} />
      <circle cx={0} cy={6} r={13} fill={p.c} stroke={p.ink} strokeWidth={SW} />
      <path d="M12 4 L26 8 L12 12Z" fill={p.b} stroke={p.ink} strokeWidth={1.4} />
      <circle cx={4} cy={3} r={3.4} fill={p.bg} stroke={p.ink} strokeWidth={1} /><circle cx={5} cy={3} r={1.4} fill={p.ink} />
      {[-12, 0, 12].map((a) => <g key={a} transform={`rotate(${a} 0 -4)`}><path d="M0 -6 L0 -30" stroke={p.ink} strokeWidth={1.8} /><circle cx={0} cy={-33} r={4} fill={p.b} stroke={p.ink} strokeWidth={1.4} /></g>)}
    </g>
  );
}

function Sun({ p, s = 1, x = 0, y = 0 }: { p: Pal; s?: number; x?: number; y?: number }) {
  const rays: ReactNode[] = [];
  for (let i = 0; i < 16; i++) rays.push(<g key={i} transform={`rotate(${i * 22.5})`}><path d="M-11 -60 L0 -112 L11 -60Z" fill={i % 2 ? p.c : p.a} stroke={p.ink} strokeWidth={SW} /><path d="M0 -62 L0 -100" stroke={p.ink} strokeWidth={1} /></g>);
  const dots: ReactNode[] = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; dots.push(<circle key={i} cx={Math.cos(a) * 128} cy={Math.sin(a) * 128} r={3.2} fill={i % 2 ? p.b : p.a} stroke={p.ink} strokeWidth={0.8} />); }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {dots}{rays}
      <circle r={58} fill={p.b} stroke={p.ink} strokeWidth={SW} /><circle r={46} fill={p.bg} stroke={p.ink} strokeWidth={1.4} />
      <path d="M-30 -10 Q-18 -22 -6 -10 Q-18 -2 -30 -10Z M6 -10 Q18 -22 30 -10 Q18 -2 6 -10Z" fill={p.bg} stroke={p.ink} strokeWidth={1.6} />
      <circle cx={-18} cy={-11} r={3} fill={p.ink} /><circle cx={18} cy={-11} r={3} fill={p.ink} />
      <path d="M0 -8 L-5 12 L5 12" fill="none" stroke={p.ink} strokeWidth={1.6} /><path d="M-14 26 Q0 36 14 26 Q0 30 -14 26Z" fill={p.a} stroke={p.ink} strokeWidth={1.4} />
      <path d="M-26 -26 Q-14 -34 -4 -28 M4 -28 Q14 -34 26 -26" fill="none" stroke={p.ink} strokeWidth={1.6} />
    </g>
  );
}

function Leaf({ p, x, y, rot, s = 1, fill }: { p: Pal; x: number; y: number; rot: number; s?: number; fill: string }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M0 0 C-12 -14 -12 -32 0 -48 C12 -32 12 -14 0 0Z" fill={fill} stroke={p.ink} strokeWidth={1.6} /><path d="M0 -2 L0 -40" stroke={p.ink} strokeWidth={1} /></g>;
}

function Bird({ p, x, y, flip }: { p: Pal; x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} stroke={p.ink} strokeWidth={1.6}>
      <path d="M-30 6 L-52 -4 L-50 14 L-30 14Z" fill={p.c} /><ellipse cx={-6} cy={8} rx={26} ry={15} fill={p.a} />
      <circle cx={24} cy={-6} r={10} fill={p.a} /><path d="M32 -8 L44 -4 L32 -1Z" fill={p.b} />
      <circle cx={26} cy={-8} r={2.6} fill={p.bg} /><path d="M-14 4 q10 10 22 0" fill="none" stroke={p.b} />
    </g>
  );
}

function Tree({ p }: { p: Pal }) {
  const parts: ReactNode[] = [];
  for (let k = 0; k < 5; k++) {
    const y = 104 - k * 44, len = 112 - k * 17;
    for (const d of [-1, 1]) {
      parts.push(<path key={`b${k}${d}`} d={`M0 ${y} Q${d * len * 0.5} ${y - 6} ${d * len} ${y - 44}`} fill="none" stroke={p.d} strokeWidth={5 - k * 0.4} strokeLinecap="round" />);
      parts.push(<Leaf key={`l${k}${d}`} p={p} x={d * len} y={y - 44} rot={d * 56} s={0.95 - k * 0.06} fill={(k + (d > 0 ? 1 : 0)) % 2 ? p.c : p.a} />);
      parts.push(<Leaf key={`m${k}${d}`} p={p} x={d * len * 0.55} y={y - 22} rot={d * 110} s={0.6} fill={p.b} />);
      parts.push(<circle key={`f${k}${d}`} cx={d * len * 0.8} cy={y - 26} r={5} fill={p.b} stroke={p.ink} strokeWidth={1.2} />);
    }
  }
  return (
    <g>
      <path d="M-14 150 C-8 96 -16 44 0 -30 C16 44 8 96 14 150Z" fill={p.d} stroke={p.ink} strokeWidth={SW} />
      <path d="M-4 140 L-2 20 M5 130 L3 40" stroke={p.b} strokeWidth={1.4} />
      {parts}
      {[-60, -30, 0, 30, 60].map((a, i) => <Leaf key={a} p={p} x={0} y={-24} rot={a} s={1.25} fill={i % 2 ? p.a : p.c} />)}
      <Bird p={p} x={-84} y={-100} /><Bird p={{ ...p, a: p.b }} x={84} y={-96} flip />
    </g>
  );
}

function Elephant({ p }: { p: Pal }) {
  return (
    <g stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      {[[-70, 0], [-36, 6], [30, 0], [62, 6]].map(([x, o], i) => <rect key={i} x={x} y={50 + o} width={26} height={78 - o} rx={9} fill={p.a} />)}
      <path d="M86 -4 q22 8 14 50" fill="none" strokeWidth={4} />
      <rect x={-92} y={-30} width={178} height={100} rx={44} fill={p.a} />
      <path d="M-60 -22 H44 V46 H-60Z" fill={p.b} />
      <path d="M-60 46 H44 L38 62 L26 46 L14 62 L2 46 L-10 62 L-22 46 L-34 62 L-46 46 L-54 62Z" fill={p.d} />
      <rect x={-48} y={-14} width={80} height={44} fill={p.c} /><circle cx={-8} cy={8} r={13} fill={p.b} /><circle cx={-8} cy={8} r={5} fill={p.d} />
      <path d="M-40 -56 H24 L36 -30 H-52Z" fill={p.d} /><path d="M-30 -56 L-8 -80 L14 -56Z" fill={p.b} />
      <circle cx={-96} cy={-8} r={44} fill={p.a} />
      <path d="M-124 10 C-152 46 -146 98 -120 118 C-110 104 -128 76 -108 40Z" fill={p.a} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${-138 + i * 2} ${50 + i * 14} q8 6 18 0`} fill="none" strokeWidth={1.2} />)}
      <ellipse cx={-70} cy={-4} rx={24} ry={38} fill={p.d} />
      <path d="M-112 34 Q-90 58 -76 42" fill="none" stroke={p.bg} strokeWidth={6} strokeLinecap="round" />
      <circle cx={-110} cy={-20} r={6} fill={p.bg} /><circle cx={-110} cy={-20} r={2.6} fill={p.ink} />
      <path d="M-110 -50 q10 -14 20 0" fill={p.b} />
      {[-120, -100, -80].map((x, i) => <circle key={x} cx={x} cy={-38 + i * 2} r={3} fill={p.b} />)}
    </g>
  );
}

function Figure({ p, kind, flip, x }: { p: Pal; kind: "male" | "female"; flip?: boolean; x: number }) {
  const skin = kind === "male" ? "#2d4a6b" : p.b;
  return (
    <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`} stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      <path d="M-34 70 L34 70 L56 146 L-56 146Z" fill={kind === "male" ? p.a : p.d} />
      {[-26, -10, 8, 24].map((xx) => <path key={xx} d={`M${xx} 76 L${xx * 1.5} 142`} stroke={p.b} strokeWidth={1.4} />)}
      <path d="M-24 6 L24 6 L34 74 L-34 74Z" fill={kind === "male" ? p.b : p.c} />
      <path d="M-24 14 Q-48 44 -30 70 M24 14 Q40 40 34 62" fill="none" strokeWidth={5} stroke={skin} />
      <path d="M-24 14 Q-48 44 -30 70 M24 14 Q40 40 34 62" fill="none" strokeWidth={1.4} />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={-14 + i * 7} cy={10 + Math.abs(2 - i) * -1 + 6} r={2.4} fill={p.a} stroke="none" />)}
      <path d="M-14 -26 C-16 -52 14 -54 16 -32 L28 -24 L16 -20 C14 -4 -14 -4 -14 -26Z" fill={skin} />
      <path d="M-10 -6 L-10 8 M10 -2 L10 8" stroke={skin} strokeWidth={9} />
      <path d="M-4 -30 Q4 -38 12 -30 Q4 -24 -4 -30Z" fill={p.bg} strokeWidth={1.5} /><circle cx={5} cy={-30} r={2.4} fill={p.ink} />
      {kind === "male" ? (
        <g><path d="M-14 -46 L-20 -78 M-6 -50 L-6 -86 M2 -50 L10 -82" strokeWidth={1.6} /><circle cx={-20} cy={-80} r={5} fill={p.c} /><circle cx={-6} cy={-88} r={5} fill={p.b} /><circle cx={10} cy={-84} r={5} fill={p.c} /><path d="M-14 -46 H16 V-38 H-14Z" fill={p.b} /></g>
      ) : (
        <path d="M-18 -30 C-22 -62 18 -64 18 -34 C28 -12 24 20 8 24 L10 -10 C0 -2 -14 -6 -18 -30Z" fill={p.c} />
      )}
    </g>
  );
}

function Figures({ p, kind }: { p: Pal; kind: "krishna" | "ram" | "wedding" }) {
  const arch = [];
  for (let i = 0; i < 15; i++) { const a = Math.PI + (i / 14) * Math.PI; arch.push(<circle key={i} cx={Math.cos(a) * 132} cy={Math.sin(a) * 132 + 20} r={3.6} fill={i % 2 ? p.b : p.a} stroke={p.ink} strokeWidth={1} />); }
  return (
    <g>
      <path d="M-132 150 L-132 20 A132 132 0 0 1 132 20 L132 150" fill="none" stroke={p.ink} strokeWidth={SW} />
      {arch}
      <Leaf p={p} x={-100} y={-86} rot={-50} fill={p.c} s={0.9} /><Leaf p={p} x={100} y={-86} rot={50} fill={p.c} s={0.9} /><Leaf p={p} x={0} y={-112} rot={0} fill={p.a} s={0.8} />
      <g transform="translate(0 4) scale(.86)">
        <Figure p={p} kind="male" x={-58} />
        <Figure p={p} kind="female" x={58} flip />
        {kind === "krishna" && <path d="M-40 18 L40 18" stroke={p.b} strokeWidth={5} strokeLinecap="round" />}
        {kind === "ram" && <g fill="none" stroke={p.ink}><path d="M-118 -30 Q-148 50 -118 140" strokeWidth={4} /><path d="M-118 -30 L-118 140" strokeWidth={1.2} /></g>}
        {kind === "wedding" && (
          <g stroke={p.ink} strokeWidth={SW}><path d="M-18 150 C-30 110 -26 92 -12 86 H12 C26 92 30 110 18 150Z" fill={p.b} /><circle cx={0} cy={74} r={13} fill={p.a} />{[-40, -20, 20, 40].map((a) => <Leaf key={a} p={p} x={0} y={66} rot={a} fill={p.c} s={0.9} />)}</g>
        )}
      </g>
      <path d="M-132 156 H132" stroke={p.ink} strokeWidth={SW} />
      {[-110, -80, -50, 50, 80, 110].map((x) => <path key={x} d={`M${x} 156 q6 -16 12 0`} fill={p.c} stroke={p.ink} strokeWidth={1.2} />)}
    </g>
  );
}

function Village({ p }: { p: Pal }) {
  const hut = (x: number, y: number, s: number, c1: string, c2: string) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`} stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      <rect x={-34} y={0} width={68} height={50} fill={c1} /><path d="M-46 0 L0 -44 L46 0Z" fill={c2} /><rect x={-9} y={20} width={18} height={30} fill={p.d} />
      <path d="M-26 -6 L26 -6" strokeWidth={1.2} />
    </g>
  );
  const tree = (x: number, y: number, s: number) => (
    <g key={`t${x}`} transform={`translate(${x} ${y}) scale(${s})`} stroke={p.ink} strokeWidth={SW}><rect x={-4} y={0} width={8} height={40} fill={p.d} /><circle cx={0} cy={-8} r={24} fill={p.c} /><circle cx={-10} cy={-12} r={4} fill={p.b} /><circle cx={10} cy={0} r={4} fill={p.b} /></g>
  );
  return (
    <g>
      <Sun p={p} x={92} y={-96} s={0.28} />
      {hut(-70, 6, 1, p.b, p.a)}{hut(62, 20, 0.8, p.bg, p.d)}
      {tree(-126, 20, 1)}{tree(118, 36, 0.8)}{tree(0, 40, 0.7)}
      <path d="M-150 90 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill={p.c} stroke={p.ink} strokeWidth={SW} />
      <ellipse cx={0} cy={118} rx={110} ry={26} fill={p.bg === "#233B53" ? p.d : "#7aa3b5"} stroke={p.ink} strokeWidth={SW} />
      <Fish p={p} x={-24} y={118} s={0.26} /><Fish p={p} x={34} y={122} s={0.22} flip />
      {[-100, -70, 70, 100].map((x) => <g key={x} stroke={p.ink} strokeWidth={1.8}><circle cx={x} cy={70} r={5} fill={p.b} /><path d={`M${x} 75 L${x} 92 M${x - 7} 82 L${x + 7} 82`} /></g>)}
      <Bird p={p} x={-60} y={-80} /><Bird p={{ ...p, a: p.b }} x={10} y={-110} flip />
    </g>
  );
}

function SunMoon({ p }: { p: Pal }) {
  const stars = [[-100, 40], [100, 60], [-70, 130], [90, 138], [0, 148]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 9} L${x + 3} ${y - 3} L${x + 9} ${y} L${x + 3} ${y + 3} L${x} ${y + 9} L${x - 3} ${y + 3} L${x - 9} ${y} L${x - 3} ${y - 3}Z`} fill={p.b} stroke={p.ink} strokeWidth={1.2} />);
  return (
    <g>
      <Sun p={p} x={0} y={-52} s={0.78} />
      <path d="M10 56 A62 62 0 1 0 10 168 A52 52 0 1 1 10 56Z" fill={p.b} stroke={p.ink} strokeWidth={SW} transform="translate(0 -10)" />
      {stars}
    </g>
  );
}

function Kohbar({ p }: { p: Pal }) {
  return (
    <g stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      {[[148, p.c], [128, p.bg], [118, p.a], [96, p.b], [80, p.bg], [70, p.d]].map(([r, f], i) => <rect key={i} x={-(r as number) / 1.414} y={-(r as number) / 1.414} width={(r as number) * 1.414} height={(r as number) * 1.414} fill={f as string} transform="rotate(45)" />)}
      <circle r={52} fill={p.bg} /><Lotus p={p} s={0.4} y={-28} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy], i) => <Fish key={i} p={p} x={dx * 100} y={dy * 100} s={0.28} rot={dx * dy * 40} flip={dx > 0} />)}
      {[-1, 1].map((d) => <path key={d} d={`M${d * 144} -40 L${d * 144} 40 M${d * 138} -20 h12 M${d * 138} 0 h12 M${d * 138} 20 h12`} strokeWidth={1.6} />)}
    </g>
  );
}

function Abstract({ p, seed }: { p: Pal; seed: number }) {
  const cols = [p.a, p.b, p.c, p.d, p.bg];
  const out: ReactNode[] = [];
  for (let row = 0; row < 9; row++) for (let c = 0; c < 6; c++) {
    const x = -125 + c * 50 + (row % 2) * 25, y = -120 + row * 30;
    out.push(<g key={`${row}-${c}`} transform={`translate(${x} ${y})`} stroke={p.ink} strokeWidth={1.4}>
      <circle r={30} fill={cols[(c + row + seed) % 5]} /><circle r={21} fill={cols[(c + row + seed + 1) % 5]} /><circle r={12} fill={cols[(c + row + seed + 2) % 5]} /><circle r={4} fill={p.ink} />
    </g>);
  }
  return <g>{out}</g>;
}

function Diya({ p }: { p: Pal }) {
  const petals: ReactNode[] = [];
  for (let i = 0; i < 12; i++) petals.push(<ellipse key={i} cx={0} cy={-34} rx={9} ry={26} fill={i % 2 ? p.a : p.b} stroke={p.ink} strokeWidth={1.4} transform={`rotate(${i * 30})`} />);
  const lamp = (x: number, y: number, s: number, k: string) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${s})`} stroke={p.ink} strokeWidth={SW} strokeLinejoin="round">
      <path d="M0 -12 C-18 -34 -6 -54 0 -72 C6 -54 18 -34 0 -12Z" fill={p.b} /><path d="M0 -20 C-7 -32 -2 -42 0 -50 C2 -42 7 -32 0 -20Z" fill={p.a} />
      <path d="M-48 0 Q0 64 48 0Z" fill={p.a} /><path d="M-36 8 Q0 36 36 8" fill="none" stroke={p.b} strokeWidth={3} /><rect x={-16} y={36} width={32} height={8} rx={3} fill={p.d} />
    </g>
  );
  return (
    <g>
      <g transform="translate(0 78)">{petals}<circle r={14} fill={p.c} stroke={p.ink} strokeWidth={1.4} /></g>
      {lamp(-92, 68, 0.7, "l")}{lamp(92, 68, 0.7, "r")}{lamp(0, -2, 1.2, "c")}
      {[[-120, -90], [-60, -112], [60, -108], [118, -84], [-40, -60], [44, -58]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill={p.b} stroke={p.ink} strokeWidth={1} />)}
    </g>
  );
}

function Flora({ p }: { p: Pal }) {
  const flower = (x: number, y: number, r: number, k: string) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${r})`} stroke={p.ink} strokeWidth={1.6}>
      {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={0} cy={-22} rx={10} ry={20} fill={i % 2 ? p.a : p.b} transform={`rotate(${i * 45})`} />)}
      <circle r={12} fill={p.d} /><circle r={4.5} fill={p.bg} />
    </g>
  );
  return (
    <g>
      <path d="M0 150 C-40 90 40 30 0 -40 C-20 -80 0 -100 0 -110" fill="none" stroke={p.c} strokeWidth={6} strokeLinecap="round" />
      {[110, 70, 30, -10, -50].map((y, i) => <Leaf key={y} p={p} x={(i % 2 ? 1 : -1) * 6} y={y} rot={(i % 2 ? 1 : -1) * 70} s={1.1} fill={i % 2 ? p.c : p.a} />)}
      {flower(0, -96, 0.95, "a")}{flower(-84, 30, 0.7, "b")}{flower(86, -20, 0.62, "c")}
      <Bird p={p} x={-70} y={-60} /><Bird p={{ ...p, a: p.b }} x={76} y={96} flip />
    </g>
  );
}

function Motif({ motif, p, seed }: { motif: string; p: Pal; seed: number }) {
  switch (motif) {
    case "fish": return <FishPair p={p} />;
    case "peacock": return <Peacock p={p} />;
    case "lotus": return <Lotus p={p} y={-20} />;
    case "sun": return <Sun p={p} />;
    case "tree": return <Tree p={p} />;
    case "elephant": return <Elephant p={p} />;
    case "krishna": return <Figures p={p} kind="krishna" />;
    case "ram": return <Figures p={p} kind="ram" />;
    case "wedding": return <Figures p={p} kind="wedding" />;
    case "village": return <Village p={p} />;
    case "sunmoon": return <SunMoon p={p} />;
    case "kohbar": return <Kohbar p={p} />;
    case "abstract": return <Abstract p={p} seed={seed} />;
    case "diya": return <Diya p={p} />;
    case "flora": return <Flora p={p} />;
    default: return <Lotus p={p} y={-20} />;
  }
}

function Border({ p, W, H, seed }: { p: Pal; W: number; H: number; seed: number }) {
  const kind = seed % 5;
  const m = 22, w = W - m * 2, h = H - m * 2;
  let band: ReactNode;
  if (kind === 0) {
    const d: string[] = [];
    for (let x = m + 4; x < W - m - 12; x += 16) { d.push(`M${x} ${m + 4} l8 11 l8 -11Z`); d.push(`M${x} ${H - m - 4} l8 -11 l8 11Z`); }
    for (let y = m + 20; y < H - m - 28; y += 16) { d.push(`M${m + 4} ${y} l11 8 l-11 8Z`); d.push(`M${W - m - 4} ${y} l-11 8 l11 8Z`); }
    band = <path d={d.join("")} fill={p.a} stroke={p.ink} strokeWidth={0.8} />;
  } else if (kind === 1) {
    band = <rect x={m + 9} y={m + 9} width={w - 18} height={h - 18} fill="none" stroke={p.b} strokeWidth={5} strokeLinecap="round" strokeDasharray="0 10" />;
  } else if (kind === 2) {
    band = <g fill="none"><rect x={m + 10} y={m + 10} width={w - 20} height={h - 20} stroke={p.a} strokeWidth={8} strokeDasharray="9 9" /><rect x={m + 10} y={m + 10} width={w - 20} height={h - 20} stroke={p.b} strokeWidth={8} strokeDasharray="9 9" strokeDashoffset={9} /></g>;
  } else if (kind === 3) {
    band = <g fill="none" strokeLinecap="round"><rect x={m + 8} y={m + 8} width={w - 16} height={h - 16} stroke={p.c} strokeWidth={3} strokeDasharray="0 8" /><rect x={m + 15} y={m + 15} width={w - 30} height={h - 30} stroke={p.a} strokeWidth={3} strokeDasharray="0 8" strokeDashoffset={4} /></g>;
  } else {
    band = <rect x={m + 10} y={m + 10} width={w - 20} height={h - 20} fill="none" stroke={p.d} strokeWidth={9} strokeDasharray="22 6 4 6" />;
  }
  return (
    <g>
      <rect x={m} y={m} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={2.4} />
      {band}
      <rect x={m + 20} y={m + 20} width={w - 40} height={h - 40} fill="none" stroke={p.ink} strokeWidth={1.6} />
      {[[m, m], [W - m, m], [m, H - m], [W - m, H - m]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill={p.b} stroke={p.ink} strokeWidth={1.6} />)}
    </g>
  );
}

export const VIEW: Record<string, [number, number]> = { portrait: [400, 500], landscape: [500, 400], square: [440, 440] };

export function Artwork({ motif, palette = "vermilion", seed = 1, orientation = "portrait", bare = false, title, className = "", wobble = false }: {
  motif: string; palette?: string; seed?: number; orientation?: string; bare?: boolean; title?: string; className?: string; wobble?: boolean;
}) {
  let p = PALETTES[palette] || PALETTES.vermilion;
  if (bare) p = p.dark ? { ...p, a: p.bg, bg: "#F2E8D6", ink: "#211D19" } : { ...p, bg: "#F7F1E5" };
  const [W, H] = bare ? [360, 360] : VIEW[orientation] || VIEW.portrait;
  const s = bare ? 1.15 : (Math.min(W, H) - 112) / 300;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} preserveAspectRatio="xMidYMid meet" style={{ display: "block", width: "100%", height: "auto" }}>
      {!bare && <rect width={W} height={H} fill={p.bg} />}
      {!bare && <Border p={p} W={W} H={H} seed={seed} />}
      <g transform={`translate(${W / 2} ${H / 2 + (bare ? 0 : 2)}) scale(${s})`} filter={wobble ? "url(#wob)" : undefined} strokeLinecap="round">
        <Motif motif={motif} p={p} seed={seed} />
      </g>
    </svg>
  );
}

/** Hidden SVG defs: hand-drawn wobble filter + organic clip masks (objectBoundingBox units). */
export function SvgDefs() {
  const scallop = (() => {
    const n = 9, m = 11; let d = "M0.03 0";
    for (let i = 0; i < n; i++) d += ` Q${(0.03 + (i + 0.5) * (0.94 / n)).toFixed(4)} -0.025 ${(0.03 + (i + 1) * (0.94 / n)).toFixed(4)} 0`;
    for (let i = 0; i < m; i++) d += ` Q1.02 ${((i + 0.5) / m).toFixed(4)} 1 ${((i + 1) / m).toFixed(4)}`;
    for (let i = n; i > 0; i--) d += ` Q${(0.03 + (i - 0.5) * (0.94 / n)).toFixed(4)} 1.025 ${(0.03 + (i - 1) * (0.94 / n)).toFixed(4)} 1`;
    for (let i = m; i > 0; i--) d += ` Q-0.02 ${((i - 0.5) / m).toFixed(4)} 0 ${((i - 1) / m).toFixed(4)}`;
    return d + "Z";
  })();
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      <defs>
        <filter id="wob" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" />
        </filter>
        <clipPath id="m-scallop" clipPathUnits="objectBoundingBox"><path d={scallop} /></clipPath>
        <clipPath id="m-arch" clipPathUnits="objectBoundingBox">
          <path d="M0 1 V0.42 C0 0.3 0.06 0.26 0.12 0.26 H0.16 C0.2 0.26 0.22 0.24 0.22 0.2 V0.16 C0.22 0.08 0.32 0 0.5 0 C0.68 0 0.78 0.08 0.78 0.16 V0.2 C0.78 0.24 0.8 0.26 0.84 0.26 H0.88 C0.94 0.26 1 0.3 1 0.42 V1Z" />
        </clipPath>
        <clipPath id="m-step" clipPathUnits="objectBoundingBox">
          <path d="M0.06 0 H0.94 V0.05 H1 V0.95 H0.94 V1 H0.06 V0.95 H0 V0.05 H0.06Z" />
        </clipPath>
        <clipPath id="m-tall" clipPathUnits="objectBoundingBox">
          <path d="M0 1 V0.22 C0 0.1 0.1 0.04 0.5 0 C0.9 0.04 1 0.1 1 0.22 V1Z" />
        </clipPath>
        <clipPath id="m-lotus" clipPathUnits="objectBoundingBox">
          <path d="M0.5 0 C0.7 0.12 0.78 0.22 0.78 0.3 C0.9 0.24 1 0.3 1 0.42 C1 0.75 0.78 1 0.5 1 C0.22 1 0 0.75 0 0.42 C0 0.3 0.1 0.24 0.22 0.3 C0.22 0.22 0.3 0.12 0.5 0Z" />
        </clipPath>
      </defs>
    </svg>
  );
}
