import type { Stage } from "@/lib/explorer/types";

type Wing = Stage["state"];

/** Wings in crossing order: up the source side, over the crown, down the destination side. */
const ANGLES = [-142, -90, -38, 38, 90, 142];
const SHORT = "M0-4C-6-10-11-26-7-48C-4-58 0-60 0-60C0-60 4-58 7-48C11-26 6-10 0-4Z";
const LONG = "M0-4C-5-9-10-24-6-50C-3-62 0-64 0-64C0-64 3-62 6-50C10-24 5-9 0-4Z";
const FILL: Record<Wing, string> = {
  done: "url(#sx-lit)",
  active: "url(#sx-violet)",
  waiting: "url(#sx-amber)",
  upcoming: "rgba(255,255,255,.035)",
  failed: "rgba(220,38,38,.10)",
};
export const LIT: Wing[] = Array(6).fill("done");
export const UNLIT: Wing[] = Array(6).fill("upcoming");

/** Shared gradients. Rendered once, in the explorer layout. */
export function SigilGradients() {
  const stops = (id: string, s: [string, string, number?][]) => (
    <radialGradient id={id} cx="50%" cy="0%" r="110%">
      {s.map(([o, c, a]) => (
        <stop key={o} offset={o} stopColor={c} stopOpacity={a} />
      ))}
    </radialGradient>
  );
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {stops("sx-lit", [["0%", "#fff"], ["18%", "#FEE2E2"], ["45%", "#DC2626"], ["78%", "#991B1B"], ["100%", "#7F1D1D", 0.7]])}
        {stops("sx-violet", [["0%", "#fff"], ["16%", "#DDD6FE"], ["45%", "#8B5CF6"], ["80%", "#6D28D9", 0.55], ["100%", "#6D28D9", 0.1]])}
        {stops("sx-amber", [["0%", "#fff"], ["16%", "#FEF3C7"], ["45%", "#F59E0B"], ["80%", "#B45309", 0.5], ["100%", "#B45309", 0.1]])}
        <radialGradient id="sx-core" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </radialGradient>
        <filter id="sx-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

/** The six-wing sigil. Fills its container; each wing shows one stage of a crossing. */
export function Sigil({ wings = LIT, ring = false, glow = true, className }: { wings?: Wing[]; ring?: boolean; glow?: boolean; className?: string }) {
  return (
    <svg className={className} width="100%" viewBox="-80 -80 160 160" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
      {ring && <circle r="69" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth=".4" />}
      {ANGLES.map((a, i) => {
        const s = wings[i];
        const bright = s === "done" || s === "active" || s === "waiting";
        return (
          <g key={a} transform={`rotate(${a})`} style={{ "--i": i } as React.CSSProperties}>
            <path
              className={s === "active" || s === "waiting" ? "wing-live" : undefined}
              d={Math.abs(a) === 90 ? LONG : SHORT}
              fill={FILL[s]}
              stroke={s === "upcoming" ? "rgba(255,255,255,.26)" : s === "failed" ? "#F87171" : undefined}
              strokeWidth={s === "failed" ? 0.9 : 0.7}
              strokeDasharray={s === "failed" ? "2.6 2.2" : undefined}
              filter={glow && bright ? "url(#sx-glow)" : undefined}
            />
            {bright && <path d="M0-6V-56" stroke="#fff" strokeOpacity=".4" strokeWidth=".45" />}
            {s === "failed" && <path d="M-3-35L3-29M3-35L-3-29" stroke="#FCA5A5" strokeWidth="1.5" strokeLinecap="round" />}
          </g>
        );
      })}
      <path d="M0-7L5 0L0 7L-5 0Z" fill="url(#sx-core)" filter={glow ? "url(#sx-glow)" : undefined} />
    </svg>
  );
}

/** Fixed starfield, drawn once on the server. */
export function Sky({ seed = 7, stars = 120 }: { seed?: number; stars?: number }) {
  let n = seed;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) r();
  return (
    <svg className="sky" aria-hidden="true">
      {Array.from({ length: stars }, (_, i) => {
        const m = r();
        return (
          <circle key={i} cx={`${(r() * 100).toFixed(2)}%`} cy={`${(r() * 100).toFixed(2)}%`} r={(0.4 + m * 0.8).toFixed(2)} fill={m > 0.8 ? "#FCA5A5" : "#fff"} opacity={(0.12 + r() * 0.45).toFixed(2)} />
        );
      })}
    </svg>
  );
}
