import { CHAINS, STAGE_VERBS } from "./meta";
import type { Stage, TxDetail, TxSummary } from "./types";

const EVM = /^0x/;
export const short = (id: string) =>
  id.length <= 14 ? id : EVM.test(id) ? `${id.slice(0, 6)}…${id.slice(-4)}` : `${id.slice(0, 5)}…${id.slice(-4)}`;

export const usd = (n: number, cents = false) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;
export const usdM = (n: number) => `$${(n / 1e6).toFixed(1)}M`;
export const count = (n: number) => n.toLocaleString("en-US");

/** List form keeps two decimals so columns align; compact drops a trailing .00. */
export const amount = (tx: Pick<TxSummary, "amount" | "token">, compact = false) => {
  const s = tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return `${compact ? s.replace(/\.00$/, "") : s} ${tx.token}`;
};

export const duration = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
};

export const ago = (at: number, now: number) => {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const utc = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hourCycle: "h23", ...o });
const CLOCK = utc({ hour: "2-digit", minute: "2-digit", second: "2-digit" });
const DAY = utc({ month: "short", day: "numeric", year: "numeric" });
const STAMP = utc({ month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
export const clock = (t: number) => CLOCK.format(t);
export const day = (t: number) => DAY.format(t);
export const stamp = (t: number) => STAMP.format(t);

export const isLive = (tx: Pick<TxSummary, "status">) => tx.status === "pending" || tx.status === "inflight";

/** Time the crossing took, or has taken so far. */
export const elapsed = (tx: TxDetail, now: number) => {
  if (isLive(tx)) return now - tx.sentAt;
  const last = tx.stages.filter((s) => s.state === "done" || s.state === "failed").at(-1);
  return (last?.at ?? tx.sentAt) - tx.sentAt;
};

export const spelled = (ms: number) => {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} minute${m === 1 ? "" : "s"}` : duration(ms);
};

export const remaining = (left: number) =>
  left <= 0
    ? "It is taking longer than usual."
    : left < 60_000
      ? "Less than a minute remains."
      : left <= 100_000
        ? "About 90 seconds remain."
        : `About ${Math.round(left / 60_000)} minutes remain.`;

export const headline = (tx: TxDetail, now: number) => {
  const a = CHAINS[tx.source].name;
  const b = CHAINS[tx.dest].name;
  if (tx.status === "completed") return `Crossed from ${a} to ${b} in ${spelled(elapsed(tx, now))}.`;
  if (tx.status === "pending") return `Waiting for ${a} to finalize. The crossing has not begun.`;
  if (tx.status === "failed")
    return `Delivery to ${b} failed.${tx.recovery ? ` The ${amount(tx, true)} can still be recovered.` : ""}`;
  return `Crossing from ${a} to ${b}. ${remaining(tx.medianSeconds * 1000 - elapsed(tx, now))}`;
};

export const stageLabel = (s: Stage, failed: boolean) => {
  const v = STAGE_VERBS[s.key];
  if (s.state === "done") return v.done;
  if (s.state === "active" || s.state === "waiting") return v.doing;
  if (s.state === "failed") return v.failed;
  return failed ? `Not ${v.done.toLowerCase()}` : v.base;
};

export const stageTime = (tx: TxDetail, i: number, now: number) => {
  const s = tx.stages[i];
  if (s.state === "done" || s.state === "failed")
    return i === 0 ? clock(s.at ?? tx.sentAt) : `+${duration((s.at ?? tx.sentAt) - tx.sentAt)}`;
  if (s.state === "active" || s.state === "waiting") return s.progress ?? `${duration(now - (s.at ?? now))} so far`;
  if (tx.status === "failed") return i === tx.stages.length - 1 ? "No transfer" : "Not reached";
  if (tx.stages[i - 1]?.state !== "upcoming") return "Next";
  return i === tx.stages.length - 1 ? "Last" : "Queued";
};

/** Public envelope shown under Raw JSON. */
export const envelope = (tx: TxDetail, now: number) => ({
  hash: tx.hash,
  status: tx.status,
  protocol: tx.protocol,
  asset: { symbol: tx.token, amount: String(tx.amount), usd: tx.usd.toFixed(2) },
  source: { chain: tx.source, block: tx.sourceBlock, tx: tx.hash, sender: tx.sender },
  destination: { chain: tx.dest, block: tx.destBlock ?? null, tx: tx.destHash ?? null, recipient: tx.recipient },
  stage: tx.stages.filter((s) => s.state === "done").length,
  sentAt: new Date(tx.sentAt).toISOString(),
  elapsedSec: Math.round(elapsed(tx, now) / 1000),
  feesUsd: tx.feeUsd.toFixed(2),
});
