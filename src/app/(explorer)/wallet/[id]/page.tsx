import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CopyButton, CopyIcon } from "@/components/explorer/copy";
import { ProtocolMark, Route, TxList } from "@/components/explorer/kit";
import { Remember } from "@/components/explorer/recent";
import { EnsClosed, Reveal } from "@/components/explorer/states";
import { Sigil, UNLIT } from "@/components/explorer/sigil";
import { LiveWallet } from "@/components/explorer/live-wallet";
import { WalletFilters } from "@/components/explorer/wallet-filters";
import { getWallet, getWalletCrossings } from "@/lib/explorer/api";
import { filterQuery, isFiltered, readFilter } from "@/lib/explorer/filter";
import { getWalletPage, isLiveData } from "@/lib/explorer/live";
import { ago, count, short, usd } from "@/lib/explorer/format";
import { CHAINS, PROTOCOLS } from "@/lib/explorer/meta";
import { readQuery } from "@/lib/explorer/query";
import type { WalletSummary } from "@/lib/explorer/types";

export const dynamic = "force-dynamic";
const FIRST = 12;
const STEP = 25;
type Props = { params: { id: string }; searchParams: Record<string, string | string[] | undefined> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (isLiveData()) {
    const q = readQuery(decodeURIComponent(params.id));
    return { title: q.kind === "address" ? `Wallet ${short(q.id)}` : "Wallet" };
  }
  const w = await getWallet(decodeURIComponent(params.id), Date.now());
  return { title: w ? (w.ens ?? short(w.address)) : "Wallet not found" };
}

export default async function WalletPage({ params, searchParams }: Props) {
  if (isLiveData()) {
    const q = readQuery(decodeURIComponent(params.id));
    if (q.kind === "ens") return <EnsClosed />;
    if (q.kind !== "address") notFound();
    const before = [searchParams.before].flat()[0];
    // A damaged cursor falls back to the newest transfers.
    const page = (await getWalletPage(q.id, before)) ?? (before ? await getWalletPage(q.id) : undefined);
    if (!page) notFound();
    return (
      <Reveal id={page.address} matched={[]}>
        <LiveWallet page={page} older={!!before} now={Date.now()} />
      </Reveal>
    );
  }
  const now = Date.now();
  const id = decodeURIComponent(params.id);
  const w = await getWallet(id, now);
  if (!w) notFound();

  const filter = readFilter(searchParams);
  const show = Math.min(1000, Math.max(FIRST, Number(searchParams.show) || FIRST));
  const { rows, total } = await getWalletCrossings(w.address, filter, show, now);
  const base = `/wallet/${encodeURIComponent(w.ens ?? w.address)}`;
  const name = w.ens ?? short(w.address);
  const moving = [w.inFlight && `${w.inFlight} In-Flight`, w.pending && `${w.pending} Pending`].filter(Boolean).join(", ");

  return (
    <main className="wrap">
      <Remember id={w.ens ?? w.address} />
      <div className="wh">
        <span className="avatar" />
        <div className="g">
          <h1>{name}</h1>
          <p className="m">
            <span className="only-d">{w.address}</span>
            <span className="only-m">{short(w.address)}</span>
            <CopyIcon value={w.address} what="wallet address" />
          </p>
        </div>
        <div className="acts">
          <CopyButton label="Copy link" />
          {w.crossings > 0 && (
            <a className="btn" href={`/api/explorer${base}/csv${filterQuery(filter)}`} download><Download size={16} aria-hidden="true" />Export CSV</a>
          )}
        </div>
      </div>

      {!w.last ? (
        <div className="mid" style={{ paddingTop: 40 }}>
          <div className="sig" style={{ width: 160 }}><Sigil wings={UNLIT} /></div>
          <h2 style={{ margin: "26px 0 12px" }}>No crossings yet</h2>
          <p className="lead">This wallet has not used any of the 8 protocols Seraph monitors.</p>
        </div>
      ) : (
        <>
          <dl className="stats">
            <Stat label="Crossings, 90 days" sub={`${w.thisWeek} this week`}>{count(w.crossings)}</Stat>
            <Stat label="Value crossed" sub="At the time of each transfer">{usd(w.valueUsd)}</Stat>
            <Stat label="In motion now" sub={moving || "Nothing in transit"}>{usd(w.inMotionUsd)}</Stat>
            <Stat label="Last active" sub={`${CHAINS[w.last.source].name} to ${CHAINS[w.last.dest].name}`}>{ago(w.last.sentAt, now)}</Stat>
            <Stat label="Protocols used" sub="Of 8 monitored">{w.byProtocol.length}</Stat>
          </dl>
          <div className="wbody">
          <Insights w={w} />
          <section className="sec">
            <div className="row sb" style={{ marginBottom: 30, gap: 20 }}>
              <h2>Crossings</h2>
              <WalletFilters base={base} filter={filter} />
            </div>
            {rows.length ? (
              <>
                <TxList rows={rows} now={now} dated label={`Crossings for ${name}`} />
                <div className="row sb" style={{ marginTop: 26, gap: 16 }}>
                  <span className="mute">Showing {rows.length} of {total}, newest first</span>
                  {rows.length < total && <Link className="btn" scroll={false} href={base + filterQuery(filter, show + STEP)}>Load {Math.min(STEP, total - rows.length)} more</Link>}
                </div>
              </>
            ) : (
              isFiltered(filter) && (
                <div className="mid" style={{ borderTop: "1px solid var(--line2)", paddingTop: 64 }}>
                  <div className="sig" style={{ width: 110 }}><Sigil wings={UNLIT} /></div>
                  <h2 style={{ margin: "22px 0 12px" }}>No crossings match these filters</h2>
                  <p className="lead" style={{ marginBottom: 28 }}>Remove a filter to see more.</p>
                  <div className="acts">
                    <Link className="btn pri" scroll={false} href={base}>Clear all filters</Link>
                  </div>
                </div>
              )
            )}
          </section>
          </div>
        </>
      )}
    </main>
  );
}

const Stat = ({ label, sub, children }: { label: string; sub: string; children: React.ReactNode }) => (
  <div><dt>{label}</dt><dd className="v">{children}</dd><dd className="s">{sub}</dd></div>
);

function Insights({ w }: { w: WalletSummary }) {
  const peak = Math.max(...w.weeks);
  const most = w.byProtocol[0].count;
  return (
    <div className="ins">
      <section>
        <h3>Crossings per week</h3>
        <ol className="wk">
          {w.weeks.map((n, i) => (
            <li key={i}>
              <span aria-hidden="true">{n}</span>
              <i style={{ height: `${(n / peak) * 82}%` }} />
              <span className="vh" style={{ visibility: "visible" }}>{i === 12 ? "This week" : `${12 - i} weeks ago`}: {n}</span>
            </li>
          ))}
        </ol>
        <div className="row sb mute" style={{ fontSize: 13, marginTop: 6 }} aria-hidden="true"><span>12 weeks ago</span><span>This week</span></div>
      </section>
      <section>
        <h3>Protocols used</h3>
        {w.byProtocol.map((p) => (
          <div className="hb" key={p.id}>
            <span className="pr" style={{ gap: 9 }}><ProtocolMark id={p.id} size={17} />{PROTOCOLS[p.id].name}</span>
            <i style={{ width: `${(p.count / most) * 100}%` }} />
            <span className="m">{p.count}</span>
          </div>
        ))}
      </section>
      <section>
        <h3>Most travelled routes</h3>
        {w.routes.map((r) => (
          <div className="row sb rt" key={r.source + r.dest}><Route source={r.source} dest={r.dest} size={19} /><span className="m">{r.count}</span></div>
        ))}
      </section>
    </div>
  );
}
