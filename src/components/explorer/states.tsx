"use client";

import { CircleCheck, Clock, Hash, LoaderCircle, Minus, RotateCw, Search, Waypoints } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { EXPLORER_HOME, PROTOCOLS } from "@/lib/explorer/meta";
import type { ProtocolId, StageState } from "@/lib/explorer/types";

import { ProtocolMark } from "./kit";
import { LIT, Sigil, Sky, UNLIT } from "./sigil";

/** In reading order. The grid fills down its columns. */
const READING: ProtocolId[] = ["layerzero-v2", "wormhole", "cctp", "stargate", "axelar", "hop", "connext", "across"];

/**
 * The search screen. While the answer is on its way every protocol reads. Once
 * it is known, `matched`, the first `settled` of them show what it was.
 */
export function Illuminating({ matched, settled = 0 }: { matched?: ProtocolId[]; settled?: number }) {
  const p = useParams<{ hash?: string; id?: string }>();
  const lit = Math.floor((settled / READING.length) * 6);
  const wings = Array.from({ length: 6 }, (_, i): StageState => (i < lit ? "done" : i === lit ? "active" : "upcoming"));
  return (
    <>
      <Sky seed={11} />
      <main className="wrap mid seeking" role="status">
        <div className="glow" />
        <div className="sig">{matched ? <Sigil wings={wings} ring /> : <Sigil wings={LIT} ring className="seek" />}</div>
        <h1>Illuminating...</h1>
        <p className="id m">{decodeURIComponent(p.hash ?? p.id ?? "")}</p>
        {p.hash && (
          // The result itself is announced when it appears, so these stay quiet.
          <ul aria-hidden="true">
            {READING.map((id, i) => (
              <li key={id}>
                <ProtocolMark id={id} size={26} />
                <b>{PROTOCOLS[id].name}</b>
                {!matched || i >= settled ? <span className="rd"><LoaderCircle size={14} />Reading</span>
                  : matched.includes(id) ? <span className="ok"><CircleCheck size={14} />Match found</span>
                  : <span><Minus size={14} />No match</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="mute">{p.hash ? "Reading 8 protocols for this hash." : "Reading every crossing this wallet has made."}</p>
      </main>
    </>
  );
}

const STEP_MS = 260;
const HOLD_MS = 800;
/** The last search shown in this tab. Moving between its transfers is not a new one. */
let shown: string | undefined;

/**
 * Shows the search screen before its result. The answer usually comes back too
 * fast to read, so this gives each protocol a beat to report what it really found.
 */
export function Reveal({ id, matched, children }: { id: string; matched: ProtocolId[]; children: React.ReactNode }) {
  const [settled, setSettled] = useState(() => (typeof window !== "undefined" && shown === id ? Infinity : 0));
  const done = settled > READING.length;
  useEffect(() => {
    if (done) {
      shown = id;
      return;
    }
    const t = setTimeout(() => setSettled(settled + 1), settled === READING.length ? HOLD_MS : STEP_MS);
    return () => clearTimeout(t);
  }, [id, settled, done]);
  return done ? <>{children}</> : <Illuminating matched={matched} settled={settled} />;
}

const TIPS = [
  { Icon: Clock, title: "Sent in the last minute?", body: "New transactions appear within 30 seconds of confirmation. Wait, then check again." },
  { Icon: Hash, title: "Check the hash", body: "Paste the source or destination hash from your wallet or bridge, not an internal order ID." },
  { Icon: Waypoints, title: "Check the protocol", body: "Seraph reads LayerZero, Wormhole, Circle CCTP, Stargate, Across, Axelar, Hop and Connext." },
];

export function TxNotFound() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const { hash = "" } = useParams<{ hash?: string }>();
  return (
    <main className="wrap mid">
      <div className="sig"><Sigil wings={UNLIT} ring /></div>
      <h1>Transaction not found</h1>
      <p className="lead">Seraph monitors 8 protocols across 16 chains. If this originated from an unsupported protocol, it won&apos;t appear here.</p>
      <p className="id m">{decodeURIComponent(hash)}</p>
      <div className="acts">
        <button type="button" className="btn pri" disabled={busy} onClick={() => start(() => router.refresh())}>
          <RotateCw size={16} aria-hidden="true" />{busy ? "Illuminating..." : "Check again"}
        </button>
        <Link className="btn" href={EXPLORER_HOME}><Search size={16} aria-hidden="true" />Search something else</Link>
      </div>
      <div className="tips">
        {TIPS.map(({ Icon, title, body }) => (
          <div key={title}><Icon size={22} aria-hidden="true" /><h3>{title}</h3><p>{body}</p></div>
        ))}
      </div>
    </main>
  );
}

/** The real API reads addresses only. */
export function EnsClosed() {
  const { id = "" } = useParams<{ id?: string }>();
  return (
    <main className="wrap mid">
      <div className="sig"><Sigil wings={UNLIT} ring /></div>
      <h1>Seraph cannot read ENS names yet</h1>
      <p className="lead">Paste the full wallet address instead.</p>
      <p className="id m">{decodeURIComponent(id)}</p>
      <div className="acts"><Link className="btn pri" href={EXPLORER_HOME}><Search size={16} aria-hidden="true" />Search an address</Link></div>
    </main>
  );
}

/** The records exist but could not be read. Never say "not found" here. */
export function Unreachable({ retry }: { retry: () => void }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const p = useParams<{ hash?: string; id?: string }>();
  return (
    <main className="wrap mid" role="alert">
      <div className="sig"><Sigil wings={UNLIT} ring /></div>
      <h1>Seraph cannot reach its records</h1>
      <p className="lead">This says nothing about your funds. Wait a moment, then try again.</p>
      <p className="id m">{decodeURIComponent(p.hash ?? p.id ?? "")}</p>
      <div className="acts">
        <button type="button" className="btn pri" disabled={busy} onClick={() => start(() => { router.refresh(); retry(); })}>
          <RotateCw size={16} aria-hidden="true" />{busy ? "Illuminating..." : "Try again"}
        </button>
      </div>
    </main>
  );
}

export function WalletNotFound() {
  const { id = "" } = useParams<{ id?: string }>();
  return (
    <main className="wrap mid">
      <div className="sig"><Sigil wings={UNLIT} ring /></div>
      <h1>Wallet not found</h1>
      <p className="lead">This is not an address Seraph can read, or the ENS name does not resolve. Check it and try again.</p>
      <p className="id m">{decodeURIComponent(id)}</p>
      <div className="acts"><Link className="btn pri" href={EXPLORER_HOME}><Search size={16} aria-hidden="true" />Search again</Link></div>
    </main>
  );
}
