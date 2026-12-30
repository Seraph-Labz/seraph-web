import "server-only";

/**
 * The explorer's sample data, and the search lookup. With SERAPH_API_URL set,
 * pages read the real API through `live.ts` and nothing here may return samples.
 */
import { amount } from "./format";
import { getHit, getWalletPage, hitOfRow, isLiveData } from "./live";
import { CHAINS, PROTOCOL_IDS } from "./meta";
import { readQuery } from "./query";
import * as sample from "./sample";
import type { LookupResult, Overview, ProtocolId, ProtocolStats, TxDetail, TxHit, TxSummary, WalletFilter, WalletSummary } from "./types";

const DAY = 86_400_000;
const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

export async function getOverview(now: number): Promise<Overview> {
  const w = sample.walletRows(now);
  return {
    volumeUsd: sum(sample.PROTOCOL_STATS, (p) => p.volumeUsd),
    crossings: sum(sample.PROTOCOL_STATS, (p) => p.crossings),
    corridors: sample.CORRIDORS,
    latest: sample.feedRows(now),
    featured: [w[0], w[2], w[1]],
    protocols: sample.PROTOCOL_STATS,
  };
}

export async function getTransaction(hash: string, now: number): Promise<TxDetail | undefined> {
  const q = readQuery(hash);
  return q.kind === "tx" ? sample.detailOf(q.id, now) : undefined;
}

export async function getProtocol(id: ProtocolId): Promise<ProtocolStats> {
  return sample.PROTOCOL_STATS.find((p) => p.id === id)!;
}

/** Undefined when the input is not an address, or the ENS name does not resolve. */
async function resolveWallet(id: string): Promise<{ address: string; ens?: string } | undefined> {
  const q = readQuery(id);
  if (q.kind === "ens") return q.id === sample.WALLET_ENS ? { address: sample.WALLET, ens: q.id } : undefined;
  if (q.kind !== "address") return undefined;
  return { address: q.id, ens: q.id === sample.WALLET ? sample.WALLET_ENS : undefined };
}
const rowsFor = (address: string, now: number) => (address === sample.WALLET ? sample.walletRows(now) : []);

const tally = <K extends string>(keys: K[]) => {
  const m = new Map<K, number>();
  keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
  return Array.from(m, ([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
};

export async function getWallet(id: string, now: number): Promise<WalletSummary | undefined> {
  const who = await resolveWallet(id);
  if (!who) return undefined;
  const rows = rowsFor(who.address, now);
  const weeks = Array<number>(13).fill(0);
  rows.forEach((r) => weeks[12 - Math.min(12, Math.floor((now - r.sentAt) / (7 * DAY)))]++);
  const moving = rows.filter((r) => r.status === "inflight" || r.status === "pending");
  return {
    ...who,
    crossings: rows.length,
    thisWeek: weeks[12],
    valueUsd: sum(rows, (r) => r.usd),
    inMotionUsd: sum(moving, (r) => r.usd),
    inFlight: moving.filter((r) => r.status === "inflight").length,
    pending: moving.filter((r) => r.status === "pending").length,
    last: rows[0],
    weeks,
    byProtocol: tally(rows.map((r) => r.protocol))
      .map(({ key, count }) => ({ id: key, count }))
      .sort((a, b) => b.count - a.count || PROTOCOL_IDS.indexOf(a.id) - PROTOCOL_IDS.indexOf(b.id)),
    routes: tally(rows.map((r) => `${r.source}>${r.dest}` as const))
      .slice(0, 4)
      .map(({ key, count }) => {
        const [source, dest] = key.split(">") as [TxSummary["source"], TxSummary["dest"]];
        return { source, dest, count };
      }),
  };
}

export async function getWalletCrossings(
  address: string,
  filter: WalletFilter,
  limit: number,
  now: number,
): Promise<{ rows: TxSummary[]; total: number }> {
  const hit = rowsFor(address, now).filter(
    (r) =>
      (!filter.status.length || filter.status.includes(r.status)) &&
      (!filter.protocol.length || filter.protocol.includes(r.protocol)) &&
      (!filter.chain.length || filter.chain.includes(r.source) || filter.chain.includes(r.dest)),
  );
  return { rows: hit.slice(0, limit), total: hit.length };
}

const hitOf = (t: TxSummary): TxHit => ({
  hash: t.hash,
  protocol: t.protocol,
  status: t.status,
  text: `${amount(t)}, ${CHAINS[t.source].name} to ${CHAINS[t.dest].name}`,
});

async function lookupLive(id: string): Promise<LookupResult> {
  const q = readQuery(id);
  if (q.kind === "ens") return { kind: "closed", id: q.id };
  if (q.kind === "address") {
    const w = await getWalletPage(q.id, undefined, 3);
    return w ? { kind: "wallet", id: q.id, address: w.address, latest: w.rows.map(hitOfRow) } : { kind: "none", id };
  }
  const tx = q.kind === "tx" ? await getHit(q.id) : undefined;
  return tx ? { kind: "tx", id: tx.hash, tx } : { kind: "none", id };
}

export async function lookup(id: string, now: number): Promise<LookupResult> {
  if (isLiveData()) return lookupLive(id);
  const q = readQuery(id);
  if (q.kind === "tx") {
    const tx = sample.summaryOf(q.id, now);
    if (tx) return { kind: "tx", id: q.id, tx: hitOf(tx) };
  } else if (q.kind === "ens" || q.kind === "address") {
    const who = await resolveWallet(q.id);
    if (who) return { kind: "wallet", id: q.id, ...who, latest: rowsFor(who.address, now).slice(0, 3).map(hitOf) };
  }
  return { kind: "none", id };
}
