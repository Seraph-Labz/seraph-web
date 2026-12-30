"use client";

import { Check, LifeBuoy, Radio } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import * as f from "@/lib/explorer/format";
import { CHAINS } from "@/lib/explorer/meta";
import type { Crossing, Money, RouteStats, Side, StageState } from "@/lib/explorer/types";

import { CopyButton, CopyIcon, ShareButton } from "./copy";
import { ChainMark, Health, Mark, ProtocolMark, StatusBadge } from "./kit";
import { Sigil } from "./sigil";
import { ExplorerLink, HALO, Json, Row, Stat, useLiveClock } from "./tx-view";

/** Chains keep their own clocks, so an arrival can be stamped before its departure. */
const took = (ms: number) => (ms < 1000 ? "Under 1s" : f.duration(ms));

/** A published estimate, without seconds it never claimed. */
const rough = (ms: number) => f.duration(ms).replace(/ 00s$/, "");

/** The delivery deadline passed with no arrival, so the bridge refunds instead. */
const isExpired = (c: Crossing, now: number) => (c.status === "pending" || c.status === "inflight") && !!c.deadline && now > c.deadline;

function headline(c: Crossing, now: number, route?: RouteStats) {
  const [a, b] = [c.from.name, c.to.name];
  if (c.status === "failed") return `Delivery to ${b} failed.${c.protocol === "across" ? " Across refunds the sender." : ""}`;
  if (c.status === "completed") {
    if (c.sentAt === undefined || c.arrivedAt === undefined) return `Crossed from ${a} to ${b}.`;
    const ms = c.arrivedAt - c.sentAt;
    return ms < 1000 ? `Crossed from ${a} to ${b} in under a second.` : `Crossed from ${a} to ${b} in ${f.spelled(ms)}.`;
  }
  if (c.status === "sent") return `Sent from ${a} to ${b}. Seraph cannot see arrivals on this route yet.`;
  if (isExpired(c, now)) return `Not delivered to ${b} before the deadline.`;
  if (c.status === "pending") return `Waiting for ${a} to finalize. The crossing has not begun.`;
  if (route?.median === undefined || c.sentAt === undefined) return `Crossing from ${a} to ${b}.`;
  return `Crossing from ${a} to ${b}. ${f.remaining(route.median - (now - c.sentAt))}`;
}

type Step = { name: string; state: StageState; time: string; note: string };
const bridged = (m: Money | undefined, verb: string, rest: string) => (m?.symbol ? `${m.text} ${verb}` : rest);

/**
 * A CCTP burn passes six known stages, but Seraph times only the burn, its
 * finality and the mint. A stage that must have happened is lit without a time.
 */
function sixSteps(c: Crossing, now: number): Step[] {
  const { have, need, typical } = c.finality ?? {};
  const waiting = c.status === "pending";
  const arrived = c.status === "completed";
  const end = c.arrivedAt === undefined ? "Time unknown" : c.sentAt === undefined ? f.clock(c.arrivedAt) : `+${took(c.arrivedAt - c.sentAt)}`;
  const later = (label: string): Pick<Step, "state" | "time"> => (arrived ? { state: "done", time: "Done" } : { state: "upcoming", time: label });
  return [
    { name: "Signed", state: "done", time: c.sentAt === undefined ? "Time unknown" : f.clock(c.sentAt), note: bridged(c.sent, "burned", "Sender burned the tokens") },
    waiting
      ? { name: "Finalizing", state: "waiting", time: need === undefined ? `${took(now - (c.sentAt ?? now))} so far` : `${have ?? 0} of ${need} blocks`, note: typical === undefined ? "Circle waits for finality" : `Usually within ${rough(typical)}` }
      : { name: "Finalized", state: "done", time: "Done", note: `${c.from.name} finalized the burn` },
    arrived ? { name: "Attested", state: "done", time: "Done", note: "Circle signed the burn" }
      : { name: waiting ? "Attest" : "Attesting", state: waiting ? "upcoming" : "active", time: waiting ? "Next" : "In progress", note: "Circle signs the burn" },
    { name: arrived ? "Relayed" : "Relay", ...later(waiting ? "Queued" : "Next"), note: arrived ? `Carried to ${c.to.name}` : "Carry the attestation" },
    { name: arrived ? "Executed" : "Execute", ...later("Queued"), ...(arrived && { time: end }), note: arrived ? "receiveMessage called" : "Call receiveMessage" },
    { name: arrived ? "Settled" : "Settle", ...later("Last"), ...(arrived && { time: end }), note: arrived ? bridged(c.received, "minted", "Tokens minted") : `Mint on ${c.to.name}` },
  ];
}

/** Elsewhere Seraph sees two moments, so each side of the crossing is one step. */
function twoSteps(c: Crossing, now: number, expired: boolean): Step[] {
  const left: Step = {
    name: "Sent",
    state: "done",
    time: c.sentAt === undefined ? "Time unknown" : f.clock(c.sentAt),
    note: c.sentAt === undefined ? `Seraph does not read ${c.from.name} yet` : bridged(c.sent, `left ${c.from.name}`, `Left ${c.from.name}`),
  };
  const arrived = bridged(c.received, `reached ${c.to.name}`, `Reached ${c.to.name}`);
  const right: Step =
    c.status === "completed" ? { name: "Arrived", state: "done", time: c.arrivedAt === undefined ? "Time unknown" : f.clock(c.arrivedAt), note: arrived }
    : c.status === "failed" ? { name: "Delivery failed", state: "failed", time: c.deadline === undefined ? "Time unknown" : f.clock(c.deadline), note: c.deadline === undefined ? `Not delivered on ${c.to.name}` : "No relayer filled it in time" }
    : c.status === "sent" ? { name: "Arrival", state: "upcoming", time: "Not tracked", note: `Check the recipient on ${c.to.name}` }
    : expired ? { name: "Not delivered", state: "upcoming", time: "Deadline passed", note: "A refund is due to the sender" }
    : { name: "In-Flight", state: "active", time: c.sentAt === undefined ? "Live" : `${took(now - c.sentAt)} so far`, note: bridged(c.expected, "expected", `On its way to ${c.to.name}`) };
  return [left, right];
}

/** One state per wing. With two steps, each lights the three wings on its side. */
const wingsOf = (steps: Step[]): StageState[] =>
  steps.length === 6 ? steps.map((s) => s.state)
  : steps.flatMap(({ state }) => (state === "active" ? ["active", "upcoming", "upcoming"] : state === "failed" ? ["upcoming", "failed", "upcoming"] : [state, state, state]));

/** Where a step's label meets its wing. Matches the wing order in sigil.tsx. */
const place = (i: number, six: boolean) => ({
  left: i < (six ? 3 : 1),
  y: six ? [363, 235, 107, 107, 235, 363][i] : 235,
  inner: six && Math.abs(i - 2.5) === 1.5 ? 166 : 100,
});

/** CCTP does not deliver by itself: past this, nobody has yet submitted the mint. */
const UNCLAIMED_MS = 60 * 60_000;

export function CrossingView({ c, route, operational, serverNow }: { c: Crossing; route?: RouteStats; operational?: boolean; serverNow: number }) {
  const live = c.status === "inflight" || (c.status === "pending" && !isExpired(c, serverNow));
  const now = useLiveClock(live, serverNow);
  const expired = isExpired(c, now);
  const steps = c.protocol === "cctp" && (c.status === "completed" || live) ? sixSteps(c, now) : twoSteps(c, now, expired);
  const six = steps.length === 6;
  const wings = wingsOf(steps);
  const title = headline(c, now, c.slow ? undefined : route);
  const unclaimed = c.protocol === "cctp" && c.status === "inflight" && c.sentAt !== undefined && now - c.sentAt > UNCLAIMED_MS;
  const halo = { "--halo": c.status === "sent" ? HALO.inflight : HALO[c.status] } as React.CSSProperties;
  const both = c.sentAt !== undefined && c.arrivedAt !== undefined;
  const got = c.received ?? c.expected;
  // The route's median mixes both CCTP speeds, so it says nothing about a slow one.
  const median = c.slow ? undefined : route?.median;
  const time = both ? c.arrivedAt! - c.sentAt! : live && c.sentAt !== undefined ? now - c.sentAt : undefined;
  // A tile appears only when there is something to put in it.
  const tiles = [
    c.sent && <Stat key="sent" label="Sent" sub={c.sent.symbol ? `On ${c.from.name}` : "See the token in Details"}><Value m={c.sent} /></Stat>,
    got && c.status !== "failed" && (
      <Stat key="got" label={c.received ? "Received" : "To be received"} sub={c.cost?.startsWith("0 ") ? "Nothing kept by the bridge" : c.cost ? `Bridge ${c.received ? "kept" : "keeps"} ${c.cost}` : `On ${c.to.name}`}><Value m={got} /></Stat>
    ),
    <Stat key="protocol" label="Protocol" sub={`${c.events.length} event${c.events.length === 1 ? "" : "s"} read`}>
      <span className="pr">{c.protocol && <ProtocolMark id={c.protocol} size={24} />}{c.protocolName}</span>
    </Stat>,
    c.status === "failed" && c.deadline !== undefined && c.sentAt !== undefined && (
      <Stat key="stopped" label="Stopped after" sub="The delivery deadline passed">{took(c.deadline - c.sentAt)}</Stat>
    ),
    time !== undefined && (
      <Stat key="time" label="Time elapsed" sub={c.finality ? `Usually up to ${rough(c.finality.typical)}` : median !== undefined ? versus(time, median, both) : both ? "Departure to arrival" : "And counting"}>{took(time)}</Stat>
    ),
    <When key="when" c={c} />,
  ].filter(Boolean);

  return (
    <main className="wrap">
      <div className="crumb">
        <span className="m">
          <span className="only-d">{c.hash}</span>
          <span className="only-m">{f.short(c.hash)}</span>
          <CopyIcon value={c.hash} what="transaction hash" />
        </span>
        <span className="row">
          <CopyButton label="Copy link" small />
          <ShareButton title={title} />
        </span>
      </div>
      <div className="txh">
        <span role="status"><StatusBadge status={c.status} big /></span>
        <h1>{title}</h1>
        {expired && <p className="dim lead">{c.protocolName} refunds the sender when a transfer misses its deadline. Seraph does not track refunds yet.</p>}
        {unclaimed && <p className="dim lead">Circle has the burn on record, but no one has submitted the mint on {c.to.name}. Return to the app you sent it from to finish.</p>}
      </div>
      {c.total > 1 && (
        <nav className="many" aria-label="Transfers in this transaction">
          <span className="mute">This transaction made {c.total} transfers.</span>
          {Array.from({ length: c.total }, (_, i) => (
            <Link key={i} className="btn sm" href={`/tx/${c.hash}?transfer=${i + 1}`} aria-current={i === c.index ? "page" : undefined}>
              Transfer {i + 1}
            </Link>
          ))}
        </nav>
      )}

      <div className="txc">
        <dl className="stats" style={{ "--n": tiles.length } as React.CSSProperties}>
          {tiles}
        </dl>

        <section className="jr only-d" aria-label="The crossing" style={halo}>
          <div className="halo" />
          <div className="sg"><Sigil wings={wings} ring /></div>
          <End side={c.from} at="a" missing="Not read by Seraph yet" />
          <ol>
            {steps.map((s, i) => (
              <li key={s.name}>
                <div className="ld" style={{ top: place(i, six).y, width: 180 - place(i, six).inner, [place(i, six).left ? "right" : "left"]: `calc(50% + ${place(i, six).inner}px)` }} />
                <div className={`stg ${place(i, six).left ? "a" : "b"} s-${s.state}`} style={{ top: place(i, six).y }}><b>{s.name}</b><span className="m">{s.time}</span><p>{s.note}</p></div>
              </li>
            ))}
          </ol>
          <End side={c.to} at="b" missing={c.status === "sent" ? "Not tracked" : c.status === "failed" ? "Never delivered" : "No transaction yet"} />
        </section>
        <div className="jr-m only-m" style={halo}>
          <div className="halo" />
          <div className="sg"><Sigil wings={wings} ring /></div>
          <div className="row sb">
            <span className="pr">{c.from.chain && <ChainMark id={c.from.chain} size={28} />}{c.from.name}</span>
            <span className="pr">{c.to.name}{c.to.chain && <ChainMark id={c.to.chain} size={28} />}</span>
          </div>
        </div>
        {live && !expired && <Progress c={c} elapsed={time ?? 0} median={median} />}
        {c.status === "failed" && c.protocol === "across" && (
          <div className="note">
            <LifeBuoy size={30} strokeWidth={1.5} aria-hidden="true" />
            <div className="g">
              <h3>The funds return to the sender</h3>
              <p>No relayer delivered this transfer before its deadline. Across returns {c.sent?.symbol ? `the ${c.sent.text}` : "the tokens"} to the sender, and nothing needs to be signed. Seraph does not track refunds yet, so check the wallet.</p>
            </div>
            {c.from.chain && <div className="acts"><ExplorerLink className="btn pri" url={CHAINS[c.from.chain].txUrl.replace(/tx\/$/, "address/") + c.sender} label="View the wallet" /></div>}
          </div>
        )}

        <section className="only-m vl">
          <h2>The crossing</h2>
          <ol className="vst">
            {steps.map((s, i) => (
              <li key={s.name} className={`s-${s.state}`}>
                <span className="nd m" aria-hidden="true">{s.state === "done" ? <Check size={18} /> : i + 1}</span>
                <div><b>{s.name}</b><p>{s.note}</p></div>
                <span className="t m">{s.time}</span>
              </li>
            ))}
          </ol>
          <div className="row" style={{ gap: 10 }}>
            {c.from.url && <ExplorerLink className="btn" url={c.from.url} label="Source tx" />}
            {c.to.url && <ExplorerLink className="btn" url={c.to.url} label="Destination tx" />}
          </div>
        </section>
      </div>
      <div className="cols">
        <Panels c={c} />
        <RouteToday c={c} route={route} operational={operational} />
      </div>
    </main>
  );
}

/** Always here, so the page keeps its shape. A dash is something Seraph cannot measure. */
function RouteToday({ c, route, operational }: { c: Crossing; route?: RouteStats; operational?: boolean }) {
  const { median, lastHour, arrived, failed } = route ?? {};
  const ended = (arrived ?? 0) + (failed ?? 0);
  const n = (x?: number) => (x === undefined ? "—" : f.count(x));
  // Cut, not rounded: 99.96% is not 100%.
  const rate = failed === undefined || !ended ? "—" : `${(Math.floor(((arrived ?? 0) / ended) * 1000) / 10).toFixed(1)}%`;
  const why = !route ? "Seraph does not measure this route yet."
    : arrived === undefined ? "Seraph cannot see arrivals on this route yet, so it has no times or success rate."
    : failed === undefined ? `${c.protocolName} transfers have no deadline, so none is counted as failed.`
    : undefined;
  return (
    <section>
      <h3 style={{ marginBottom: 12 }}>This route today</h3>
      <dl className="kv tight">
        <Row label="Median time">{median === undefined ? "—" : took(median)}</Row>
        <Row label="Crossings, last hour">{n(lastHour)}</Row>
        <Row label="Arrived, 24 hours">{n(arrived)}</Row>
        <Row label="Failed, 24 hours">{n(failed)}</Row>
        <Row label="Success rate">{rate}</Row>
        <Row label={c.protocolName}><Health none={!operational} /></Row>
      </dl>
      {why && <p className="mute" style={{ fontSize: 13.5, marginTop: 14 }}>{why}</p>}
    </section>
  );
}

const versus = (time: number, median: number, arrived: boolean) => {
  const delta = time - median;
  if (!arrived) return `Median is ${took(median)}`;
  return Math.abs(delta) < 1000 ? "Matches the median" : `${f.duration(Math.abs(delta))} ${delta < 0 ? "faster" : "slower"} than the median`;
};

function Progress({ c, elapsed, median }: { c: Crossing; elapsed: number; median?: number }) {
  const { have, need, typical } = c.finality ?? {};
  const waiting = c.status === "pending";
  const usual = waiting ? typical : median;
  const blocks = waiting && need !== undefined;
  const pct = Math.min(99, blocks ? ((have ?? 0) / need) * 100 : usual ? (elapsed / usual) * 100 : 0);
  const text = blocks ? `${have ?? 0} of ${need} block confirmations`
    : usual === undefined ? `${took(elapsed)} elapsed`
    : waiting ? `${took(elapsed)} elapsed. Finality usually takes up to ${rough(usual)}`
    : `${took(elapsed)} elapsed of a typical ${took(usual)}`;
  return (
    <div className="prog">
      {(blocks || usual !== undefined) && (
        <div className={`bar${waiting ? " am" : ""}`} role="progressbar" aria-label="Crossing progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-valuetext={text}>
          <i style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="row sb">
        <span>{text}</span>
        <span><Radio size={15} aria-hidden="true" />{waiting ? "Live. No action is needed from you." : "Live. This page updates when the transfer arrives."}</span>
      </div>
    </div>
  );
}

const Value = ({ m }: { m: Money }) =>
  m.symbol ? <span className="amt">{m.logo && <Mark src={m.logo} size={22} />}{m.text}</span> : <span className="pr">{m.text}</span>;

function When({ c }: { c: Crossing }) {
  const t = c.sentAt ?? c.arrivedAt;
  return <Stat label={c.sentAt === undefined ? "Arrived at" : "Sent at"} sub={t === undefined ? "Unknown" : f.day(t)}>{t === undefined ? "—" : `${f.clock(t)} UTC`}</Stat>;
}

function End({ side, at, missing }: { side: Side; at: "a" | "b"; missing: string }) {
  return (
    <div className={`end ${at}`}>
      {side.chain && <ChainMark id={side.chain} size={60} />}
      <h3>{side.name}</h3>
      <p>{side.block !== undefined ? `Block ${f.count(side.block)}` : missing}</p>
      {side.hash && <p className="m dim">{f.short(side.hash)}<CopyIcon value={side.hash} what={`${side.name} transaction hash`} /></p>}
      {side.url && <ExplorerLink url={side.url} />}
    </div>
  );
}

const TABS = ["Details", "Events", "Raw JSON"] as const;

function Panels({ c }: { c: Crossing }) {
  const [tab, setTab] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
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
            {t}{i === 1 && <i>{c.events.length}</i>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 0 && (
          <dl className="kv">
            {c.details.map((d) => <Row key={d.label} label={d.label}>{d.value}{d.copy && <CopyIcon value={d.value} what={d.label.toLowerCase()} />}</Row>)}
          </dl>
        )}
        {tab === 1 && (
          <ol className="evs">
            {c.events.map((e) => (
              <li key={`${e.chain}${e.hash}${e.logIndex}`}>
                <Sigil glow={false} wings={Array.from({ length: 6 }, (_, i): StageState => (e.side === "dest" || i < 3 ? "done" : "upcoming"))} />
                <div>
                  <h3>{e.side === "source" ? "Sent from" : "Arrived on"} {e.chain}</h3>
                  {e.at !== undefined && <p className="m mute" style={{ fontSize: 13, margin: "3px 0 9px" }}>{f.day(e.at)}, {f.clock(e.at)} UTC</p>}
                  <p className="f">
                    <span><span className="mute">Protocol</span>&ensp;{e.protocol}</span>
                    {e.block !== undefined && <span><span className="mute">Block</span>&ensp;<span className="m">{f.count(e.block)}</span></span>}
                    {e.logIndex !== undefined && <span><span className="mute">Log</span>&ensp;<span className="m">{e.logIndex}</span></span>}
                    <span><span className="mute">Tx</span>&ensp;<span className="m">{f.short(e.hash)}</span></span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
        {tab === 2 && (
          <div style={{ paddingTop: 14 }}>
            <CopyButton value={c.json} label="Copy JSON" small />
            <pre className="code"><Json text={c.json} /></pre>
          </div>
        )}
      </div>
    </section>
  );
}
