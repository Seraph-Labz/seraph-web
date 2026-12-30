"use client";

import { ArrowUpRight, Check, LifeBuoy, Radio } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import * as f from "@/lib/explorer/format";
import { CHAINS, PROTOCOLS, TOKENS } from "@/lib/explorer/meta";
import type { ProtocolStats, Stage, TxDetail } from "@/lib/explorer/types";

import { CopyButton, CopyIcon, ShareButton } from "./copy";
import { ChainMark, Health, Mark, ProtocolMark, StatusBadge } from "./kit";
import { Sigil } from "./sigil";

const REFRESH_MS = 15_000;
export const HALO = { completed: "rgba(220,38,38,.17)", inflight: "rgba(109,40,217,.28)", pending: "rgba(245,158,11,.13)", failed: "rgba(220,38,38,.13)" };

/** Ticks once a second while the crossing is live, and asks the server for news every 15. */
export function useLiveClock(live: boolean, serverNow: number) {
  const router = useRouter();
  const [now, setNow] = useState(serverNow);
  // Follow the server's clock, not the device's, which may be wrong.
  const base = useRef({ server: serverNow, mono: 0 });
  useEffect(() => {
    base.current = { server: serverNow, mono: performance.now() };
    setNow(serverNow);
  }, [serverNow]);
  useEffect(() => {
    if (!live) return;
    const tick = setInterval(() => setNow(base.current.server + performance.now() - base.current.mono), 1000);
    const poll = setInterval(() => document.visibilityState === "visible" && router.refresh(), REFRESH_MS);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [live, router]);
  return now;
}

export const ExplorerLink = ({ url, className, label = "View on explorer" }: { url: string; className?: string; label?: string }) => (
  <a className={className} href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={14} aria-hidden="true" /></a>
);

export function TxView({ tx, protocol, serverNow }: { tx: TxDetail; protocol: ProtocolStats; serverNow: number }) {
  const live = f.isLive(tx);
  const now = useLiveClock(live, serverNow);
  const failed = tx.status === "failed";
  const wings = tx.stages.map((s) => s.state);
  const took = f.elapsed(tx, now);
  const median = tx.medianSeconds * 1000;
  const title = f.headline(tx, now);
  const delta = took - median;
  const halo = { "--halo": HALO[tx.status] } as React.CSSProperties;
  const sourceUrl = CHAINS[tx.source].txUrl + tx.hash;

  return (
    <main className="wrap">
      <div className="crumb">
        <span className="m">
          <span className="only-d">{tx.hash}</span>
          <span className="only-m">{f.short(tx.hash)}</span>
          <CopyIcon value={tx.hash} what="transaction hash" />
        </span>
        <span className="row">
          <CopyButton label="Copy link" small />
          <ShareButton title={title} />
        </span>
      </div>
      <div className="txh">
        <span role="status"><StatusBadge status={tx.status} big /></span>
        <h1>{title}</h1>
      </div>

      <div className="txc">
        <dl className="stats">
          <Stat label="Amount" sub={f.usd(tx.usd, true)}>{f.amount(tx, true)}</Stat>
          <Stat label="Protocol" sub={tx.variant}><span className="pr"><ProtocolMark id={tx.protocol} size={24} />{PROTOCOLS[tx.protocol].name}</span></Stat>
          <Stat
            label={failed ? "Stopped after" : "Time elapsed"}
            sub={
              tx.status !== "completed" ? `Median is ${f.duration(median)}`
              : Math.abs(delta) < 1000 ? "Matches the median"
              : `${f.duration(Math.abs(delta))} ${delta < 0 ? "faster" : "slower"} than the median`
            }
          >
            {f.duration(took)}
          </Stat>
          <Stat label={live ? "Fees so far" : failed ? "Fees paid" : "Total fees"} sub={tx.feeNative}>{f.usd(tx.feeUsd, true)}</Stat>
          <Stat label="Sent" sub={f.day(tx.sentAt)}>{f.clock(tx.sentAt)} UTC</Stat>
        </dl>

        {/* Wide screens: the sigil with its six stages named around it. */}
        <section className="jr only-d" aria-label="The crossing" style={halo}>
          <div className="halo" />
          <div className="sg"><Sigil wings={wings} ring /></div>
          <End tx={tx} side="a" />
          <ol>
            {tx.stages.map((s, i) => {
              const y = [363, 235, 107, 107, 235, 363][i];
              const inner = Math.abs(i - 2.5) === 1.5 ? 166 : 100;
              return (
                <li key={s.key}>
                  <div className="ld" style={{ top: y, width: 180 - inner, [i < 3 ? "right" : "left"]: `calc(50% + ${inner}px)` }} />
                  <div className={`stg ${i < 3 ? "a" : "b"} s-${s.state}`} style={{ top: y }}>
                    <b>{f.stageLabel(s, failed)}</b>
                    <span className="m">{f.stageTime(tx, i, now)}</span>
                    <p>{s.note}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <End tx={tx} side="b" />
        </section>
        <div className="jr-m only-m" style={halo}>
          <div className="halo" />
          <div className="sg"><Sigil wings={wings} ring /></div>
          <div className="row sb">
            <span className="pr"><ChainMark id={tx.source} size={28} />{CHAINS[tx.source].name}</span>
            <span className="pr">{CHAINS[tx.dest].name}<ChainMark id={tx.dest} size={28} /></span>
          </div>
        </div>

        {live && <Progress tx={tx} took={took} median={median} />}
        {tx.recovery && (
          <div className="note">
            <LifeBuoy size={30} strokeWidth={1.5} aria-hidden="true" />
            <div className="g"><h3>{tx.recovery.title}</h3><p>{tx.recovery.body}</p></div>
            <div className="acts">
              <CopyButton value={tx.recovery.revertData} label="Copy revert data" />
              <ExplorerLink className="btn pri" url={tx.recovery.href} label={tx.recovery.label} />
            </div>
          </div>
        )}

        <section className="only-m vl">
          <h2>The crossing</h2>
          <ol className="vst">
            {tx.stages.map((s, i) => (
              <li key={s.key} className={`s-${s.state}`}>
                <span className="nd m" aria-hidden="true">{s.state === "done" ? <Check size={18} /> : i + 1}</span>
                <div><b>{f.stageLabel(s, failed)}</b><p>{s.note}</p></div>
                <span className="t m">{f.stageTime(tx, i, now)}</span>
              </li>
            ))}
          </ol>
          <div className="row" style={{ gap: 10 }}>
            <ExplorerLink className="btn" url={sourceUrl} label="Source tx" />
            {tx.destHash && <ExplorerLink className="btn" url={CHAINS[tx.dest].txUrl + tx.destHash} label="Destination tx" />}
          </div>
        </section>
      </div>

      <div className="cols">
        <Panels tx={tx} now={now} />
        <section>
          <h3 style={{ marginBottom: 12 }}>This route today</h3>
          <dl className="kv tight">
            <Row label="Median time">{f.duration(protocol.medianSeconds * 1000)}</Row>
            <Row label="Crossings, last hour">{f.count(protocol.perHour)}</Row>
            <Row label="Stuck right now">{protocol.stuck}</Row>
            <Row label="Success rate">{protocol.successRate.toFixed(1)}%</Row>
            <Row label={PROTOCOLS[tx.protocol].name}><Health degraded={protocol.degraded} /></Row>
          </dl>
        </section>
      </div>
    </main>
  );
}

export const Stat = ({ label, sub, children }: { label: string; sub: string; children: React.ReactNode }) => (
  <div><dt>{label}</dt><dd className="v">{children}</dd><dd className="s">{sub}</dd></div>
);
export const Row = ({ label, children, text }: { label: string; children: React.ReactNode; text?: boolean }) => (
  <div><dt>{label}</dt><dd className={text ? "t" : undefined}>{children}</dd></div>
);

function End({ tx, side }: { tx: TxDetail; side: "a" | "b" }) {
  const id = side === "a" ? tx.source : tx.dest;
  const block = side === "a" ? tx.sourceBlock : tx.destBlock;
  const hash = side === "a" ? tx.hash : tx.destHash;
  return (
    <div className={`end ${side}`}>
      <ChainMark id={id} size={60} />
      <h3>{CHAINS[id].name}</h3>
      <p>{block ? `Block ${f.count(block)}` : (tx.destNote ?? "No transaction")}</p>
      {hash && (
        <>
          <p className="m dim">{f.short(hash)}<CopyIcon value={hash} what={`${CHAINS[id].name} transaction hash`} /></p>
          <ExplorerLink url={CHAINS[id].txUrl + hash} />
        </>
      )}
    </div>
  );
}

function Progress({ tx, took, median }: { tx: TxDetail; took: number; median: number }) {
  const c = tx.status === "pending" ? tx.confirmations : undefined;
  const pct = Math.min(99, (c ? c.have / c.need : took / median) * 100);
  const text = c ? `${c.have} of ${c.need} block confirmations` : `${f.duration(took)} elapsed of a typical ${f.duration(median)}`;
  return (
    <div className="prog">
      <div className={`bar${tx.status === "pending" ? " am" : ""}`} role="progressbar" aria-label="Crossing progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-valuetext={text}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <div className="row sb">
        <span>{text}</span>
        <span><Radio size={15} aria-hidden="true" />{tx.status === "pending" ? "Live. No action is needed from you." : "Live. This page updates as each wing lights."}</span>
      </div>
    </div>
  );
}

const TABS = ["Details", "Events", "Raw JSON"] as const;

function Panels({ tx, now }: { tx: TxDetail; now: number }) {
  const [tab, setTab] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const events = tx.stages.map((s, i) => ({ s, i })).filter(({ s }) => s.state === "done" || s.state === "failed");
  const json = JSON.stringify(f.envelope(tx, now), null, 2);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (tab + step + TABS.length) % TABS.length;
    setTab(next);
    refs.current[next]?.focus();
  };
  return (
    <section>
      <div className="tabs" role="tablist" aria-label="Transaction data" onKeyDown={onKeyDown}>
        {TABS.map((t, i) => (
          <button key={t} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`tab-${i}`} aria-selected={i === tab} aria-controls="tab-panel" tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}>
            {t}{i === 1 && <i>{events.length}</i>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 0 && (
          <dl className="kv">
            {tx.details.map((d) => (
              <Row key={d.label} label={d.label} text={!!d.kind && d.kind !== "mono"}>
                {d.kind === "token" ? <span className="pr"><Mark src={TOKENS[tx.token]} size={22} />{d.value}</span> : d.value}
                {d.copy && <CopyIcon value={d.value} what={d.label.toLowerCase()} />}
              </Row>
            ))}
          </dl>
        )}
        {tab === 1 && (
          <ol className="evs">
            {events.map(({ s, i }) => (
              <li key={s.key}>
                <Sigil glow={false} wings={tx.stages.map((x, j): Stage["state"] => (j <= i ? x.state : "upcoming"))} />
                <div>
                  <div className="row sb"><h3>{f.stageLabel(s, false)} {i < 3 ? `on ${CHAINS[tx.source].name}` : `on ${CHAINS[tx.dest].name}`}</h3><span className="m">{i === 0 ? "+0s" : f.stageTime(tx, i, now)}</span></div>
                  <p className="m mute" style={{ fontSize: 13, margin: "3px 0 9px" }}>{f.clock(s.at ?? tx.sentAt)} UTC</p>
                  <p className="dim">{s.note}</p>
                  {s.facts && <p className="f">{s.facts.map((x) => <span key={x.label}><span className="mute">{x.label}</span>&ensp;<span className="m">{x.value}</span></span>)}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        {tab === 2 && (
          <div style={{ paddingTop: 14 }}>
            <CopyButton value={json} label="Copy JSON" small />
            <pre className="code"><Json text={json} /></pre>
          </div>
        )}
      </div>
    </section>
  );
}

/** Colors keys, strings and numbers in already-serialized JSON. */
export function Json({ text }: { text: string }) {
  return (
    <>
      {text.split(/("(?:[^"\\]|\\.)*"(?:\s*:)?)/).map((part, i) => {
        if (i % 2) return part.endsWith(":") ? <span key={i}><span className="k">{part.slice(0, -1)}</span>:</span> : <span key={i} className="s">{part}</span>;
        return part.split(/(\d+|null)/).map((p, j) => (j % 2 ? <span key={`${i}.${j}`} className="n">{p}</span> : p));
      })}
    </>
  );
}
