import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FlowMap } from "@/components/explorer/flow-map";
import { Health, ProtocolMark, STATUS_ICON, TxList } from "@/components/explorer/kit";
import { LiveList } from "@/components/explorer/live-list";
import { LiveMark } from "@/components/explorer/live-mark";
import { SearchBox } from "@/components/explorer/search-box";
import { Sigil, Sky } from "@/components/explorer/sigil";
import { getOverview } from "@/lib/explorer/api";
import { amount, count, usdM } from "@/lib/explorer/format";
import { getLiveOverview, isLiveData } from "@/lib/explorer/live";
import { CHAINS, PROTOCOL_IDS, PROTOCOLS, STATUS_LABEL, txHref } from "@/lib/explorer/meta";
import type { LiveOverview } from "@/lib/explorer/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explorer", description: "Follow any transaction from one chain to another." };

export default async function ExplorePage() {
  const now = Date.now();
  const live = isLiveData();
  const o = live ? undefined : await getOverview(now);
  // Search stands on its own, so it must survive the overview failing.
  const real = live ? await getLiveOverview(now).catch(() => undefined) : undefined;
  return (
    <>
      <Sky stars={130} />
      <main>
        <section className="hero">
          <div className="wm"><Sigil glow={false} /></div>
          <div className="glow" />
          <div className="in wrap">
            <div className="sig"><Sigil /></div>
            <h1>Seraph</h1>
            <p className="lead">Follow any transaction from one chain to another.</p>
            <SearchBox variant="hero" live={live} />
            <p className="hint">{live ? "Hashes and wallet addresses. 8 protocols across 16 chains." : "Hashes, addresses and ENS names. 8 protocols across 16 chains."}</p>
            {o && <div className="feat">
              {o.featured.map((t) => (
                <Link className="btn" key={t.hash} href={`/tx/${t.hash}`} prefetch={false}>
                  <ProtocolMark id={t.protocol} size={22} />
                  <span className="m">{amount(t, true)}</span>
                  <span className="dim row" style={{ gap: 7 }}>{CHAINS[t.source].name}<ArrowRight size={13} aria-label="to" />{CHAINS[t.dest].name}</span>
                </Link>
              ))}
            </div>}
            {real && real.featured.length > 0 && <div className="feat real">
              {real.featured.map((r) => {
                const Icon = STATUS_ICON[r.status];
                return (
                <Link className="btn" key={r.hash + r.transfer} href={txHref(r)} prefetch={false}>
                  {r.protocol && <ProtocolMark id={r.protocol} size={22} />}
                  {r.amount && <span className={r.amount.symbol ? "m" : undefined}>{r.amount.text}</span>}
                  <span className="dim row" style={{ gap: 7 }}>{r.from.name}<ArrowRight size={13} aria-label="to" />{r.to.name}</span>
                  <span className={`ic b-${r.status}`} title={STATUS_LABEL[r.status]}><Icon size={15} aria-hidden="true" /><span className="vh">{STATUS_LABEL[r.status]}</span></span>
                </Link>
                );
              })}
            </div>}
          </div>
        </section>
        {live && <Today o={real} now={now} />}
        {o && <div className="wrap">
          <section className="flowsec">
            <div className="sech">
              <div>
                <h2>Where value is crossing now</h2>
                <p>Each arc joins two chains. The wider the arc, the more value moved between them in the last 24 hours, in both directions.</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="m" style={{ fontSize: 32, letterSpacing: "-.05em", lineHeight: 1.2 }}>{usdM(o.volumeUsd)}</div>
                <span className="mute" style={{ fontSize: 14, whiteSpace: "nowrap" }}>{count(o.crossings)} crossings in 24 hours</span>
              </div>
            </div>
            <FlowMap corridors={o.corridors} />
          </section>
          <section className="sec" id="latest">
            <div className="sech"><h2>Latest crossings</h2></div>
            <TxList rows={o.latest} now={now} label="Latest crossings" />
          </section>
          <section className="sec" id="protocols">
            <div className="sech"><h2>Protocol health</h2></div>
            <div className="hgrid">
              {o.protocols.map((p) => (
                <div key={p.id}>
                  <ProtocolMark id={p.id} size={38} />
                  <div><b>{PROTOCOLS[p.id].name}</b><Health degraded={p.degraded} /></div>
                </div>
              ))}
            </div>
          </section>
        </div>}
      </main>
    </>
  );
}

/** The same page on real data. Counts, not dollars: the API has no prices yet. */
function Today({ o, now }: { o?: LiveOverview; now: number }) {
  return (
    <div className="wrap">
      <section className="flowsec">
        <div className="sech">
          <div>
            <h2>Where value is crossing now</h2>
            <p>Each arc joins two chains. The wider the arc, the more transfers crossed between them in the last 24 hours, in both directions.</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="m" style={{ fontSize: 32, letterSpacing: "-.05em", lineHeight: 1.2 }}>{o ? count(o.crossings) : "—"}</div>
            <span className="mute" style={{ fontSize: 14, whiteSpace: "nowrap" }}>crossings in 24 hours</span>
          </div>
        </div>
        <FlowMap corridors={o?.corridors ?? []} unit="crossings" />
      </section>
      <section className="sec" id="latest">
        <div className="sech"><h2>Latest crossings</h2><LiveMark /></div>
        {o?.latest.length ? <LiveList rows={o.latest} now={now} label="Latest crossings" />
          : <p className="dim none">{o ? "No crossing has been seen yet. The first will appear here." : "Seraph cannot reach its records, so the latest crossings are not shown. This page will try again."}</p>}
      </section>
      <section className="sec" id="protocols">
        <div className="sech"><h2>Protocol health</h2></div>
        <div className="hgrid">
          {PROTOCOL_IDS.map((id) => (
            <div key={id}>
              <ProtocolMark id={id} size={38} />
              <div><b>{PROTOCOLS[id].name}</b><Health none={!o?.operational.includes(id)} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
