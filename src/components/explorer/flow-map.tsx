"use client";

import { useState } from "react";

import { count, usdM } from "@/lib/explorer/format";
import { CHAINS } from "@/lib/explorer/meta";
import type { ChainId, Corridor } from "@/lib/explorer/types";

import { ChainMark } from "./kit";

/** Busiest chains sit in the middle, so the widest arcs stay short. */
const ORDER: ChainId[] = ["gnosis", "mantle", "linea", "hyperevm", "polygon", "optimism", "arbitrum", "ethereum", "base", "solana", "bsc", "avalanche", "zksync", "scroll", "blast", "robinhood"];
const W = 1200;
const LINE = 372;

/** Every chain keeps its place, whether or not anything crossed. */
export function FlowMap({ corridors, unit = "usd" }: { corridors: Corridor[]; unit?: "usd" | "crossings" }) {
  const step = W / ORDER.length;
  const x = (c: ChainId) => step * (ORDER.indexOf(c) + 0.5);
  const format = unit === "usd" ? usdM : count;
  const sorted = [...corridors].sort((p, q) => q.size - p.size);
  const max = sorted[0]?.size ?? 0;
  const [on, setOn] = useState(0);
  const arcs = sorted.map((c) => {
    const [l, r] = [x(c.a), x(c.b)].sort((p, q) => p - q);
    const rise = Math.min(34 + (r - l) * 0.42, LINE);
    return { ...c, rise, mid: (l + r) / 2, d: `M${l} ${LINE}A${(r - l) / 2} ${rise} 0 0 1 ${r} ${LINE}`, w: 1 + (c.size / max) * 8, o: 0.32 + (c.size / max) * 0.58 };
  });
  // New data can hold fewer arcs than the one under the pointer.
  const top: (typeof arcs)[number] | undefined = arcs[on] ?? arcs[0];
  const volume = (id: ChainId) => corridors.reduce((a, c) => a + (c.a === id || c.b === id ? c.size : 0), 0);
  return (
    <div className="flow">
      <svg viewBox={`0 0 ${W} ${LINE}`} aria-hidden="true" onMouseLeave={() => setOn(0)}>
        <path d={`M0 ${LINE}H${W}`} stroke="rgba(255,255,255,.17)" />
        {[...arcs].reverse().map((a) => a !== top && <path key={a.d} className="arc" d={a.d} strokeWidth={a.w} strokeOpacity={a.o} />)}
        {top && <path className="arc on" d={top.d} strokeWidth={Math.max(3, top.w)} filter="url(#sx-glow)" />}
        {arcs.map((a, i) => <path key={a.d} className="hit" d={a.d} onMouseEnter={() => setOn(i)} />)}
      </svg>
      <div style={{ position: "absolute", inset: "0 0 auto", aspectRatio: `${W} / ${LINE}`, pointerEvents: "none" }}>
        {top && <div className="tip" style={{ left: `${(top.mid / W) * 100}%`, top: `${((LINE - top.rise) / LINE) * 100}%` }}>
          <b>{CHAINS[top.a].name} and {CHAINS[top.b].name}</b>
          <br />
          <span className="m dim">{format(top.size)}{unit === "crossings" && ` crossing${top.size === 1 ? "" : "s"}`}</span>
        </div>}
      </div>
      <ul aria-label={`${unit === "usd" ? "Value crossed" : "Crossings"} by chain, last 24 hours`} style={{ gridTemplateColumns: `repeat(${ORDER.length}, 1fr)` }}>
        {ORDER.map((id) => (
          <li key={id}>
            <ChainMark id={id} size={34} />
            <span>{id === "robinhood" ? "Robinhood" : CHAINS[id].name}</span>
            <span className="m">{volume(id) ? format(volume(id)) : <><span className="vh">None seen</span><i aria-hidden="true">—</i></>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
