import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ChainMark, ProtocolMark, StatusBadge } from "@/components/explorer/kit";
import { Shell } from "@/components/explorer/shell";
import { Sigil, Sky } from "@/components/explorer/sigil";
import { explorerOpen } from "@/lib/explorer/gate";
import { CHAIN_IDS, CHAINS, EXPLORER_HOME, GITHUB_URL, PROTOCOL_IDS, PROTOCOLS, X_URL } from "@/lib/explorer/meta";
import type { StageState, TxStatus } from "@/lib/explorer/types";

const wings = (lit: number, next: StageState = "upcoming"): StageState[] =>
  Array.from({ length: 6 }, (_, i) => (i < lit ? "done" : i === lit ? next : "upcoming"));

const STAGES = [
  ["Signed", "The sender locks or burns funds on the source chain."],
  ["Finalized", "The source chain makes that block permanent."],
  ["Attested", "The bridge's verifiers sign the message."],
  ["Relayed", "A relayer carries it to the destination chain."],
  ["Executed", "The destination contract runs the message."],
  ["Settled", "The recipient holds the funds."],
];

const STATES: { status: TxStatus; wings: StageState[]; body: string }[] = [
  { status: "pending", wings: wings(1, "waiting"), body: "Signed, and waiting for the source chain to finalize." },
  { status: "inflight", wings: wings(3, "active"), body: "Between chains. The lit wing shows who holds it now." },
  { status: "completed", wings: wings(6), body: "Delivered. The funds are on the destination chain." },
  { status: "failed", wings: wings(4, "failed"), body: "Stopped. The broken wing shows where, and what to do next." },
];

export default function Home() {
  const open = explorerOpen();
  return (
    <Shell>
      <Sky stars={130} />
      <main>
        <section className="hero land">
          <div className="wm"><Sigil glow={false} /></div>
          <div className="glow" />
          <div className="in wrap">
            <div className="sig"><Sigil /></div>
            <h1><span>Every chain.</span> <span>Every bridge.</span> <span>One truth.</span></h1>
            <p className="lead">
              Seraph is a cross-chain transaction explorer. Paste one hash and read the whole route: the chain it left, the bridge
              that carried it, and the chain where it lands.
            </p>
            <div className="acts">
              {open ? (
                <Link className="btn pri" href={EXPLORER_HOME}>Open the explorer<ArrowRight size={16} aria-hidden="true" /></Link>
              ) : (
                <a className="btn pri" href={X_URL} target="_blank" rel="noopener noreferrer">Follow on X<ArrowUpRight size={16} aria-hidden="true" /></a>
              )}
              <a className="btn" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">View on GitHub<ArrowUpRight size={16} aria-hidden="true" /></a>
            </div>
            {!open && <p className="hint">In development. The explorer is not open yet.</p>}
          </div>
        </section>

        <div className="wrap">
          <section id="stages">
            <div className="sech"><div><h2>Six stages, six wings</h2><p>Every bridge works differently. Seraph reads them all as the same six steps, and lights one wing for each.</p></div></div>
            <ol className="stages">
              {STAGES.map(([name, body], i) => (
                <li key={name}>
                  <Sigil wings={wings(i + 1)} />
                  <div><h3>{name}</h3><p>{body}</p></div>
                </li>
              ))}
            </ol>
          </section>

          <section className="sec">
            <div className="sech"><div><h2>Always know where it stands</h2><p>A crossing is in one of four states. Each has its own color and its own icon.</p></div></div>
            <ul className="states">
              {STATES.map((s) => (
                <li key={s.status}>
                  <Sigil wings={s.wings} />
                  <div><StatusBadge status={s.status} /><p>{s.body}</p></div>
                </li>
              ))}
            </ul>
          </section>

          <section className="sec" id="coverage">
            <div className="sech"><div><h2>Eight bridges, sixteen chains</h2><p>One search covers all of them. You do not need to know which bridge carried the transaction.</p></div></div>
            <ul className="marks">
              {PROTOCOL_IDS.map((id) => <li key={id}><ProtocolMark id={id} size={32} />{PROTOCOLS[id].name}</li>)}
            </ul>
            <ul className="marks small">
              {CHAIN_IDS.map((id) => <li key={id}><ChainMark id={id} size={24} />{CHAINS[id].name}</li>)}
            </ul>
          </section>
        </div>
      </main>
    </Shell>
  );
}
