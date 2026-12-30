import "server-only";

/**
 * Client for the Seraph API (`api/` in the seraph repo). Turns its transfers
 * into what the pages show, and invents nothing it does not say.
 */
import { cache } from "react";

import { CHAINS, PROTOCOLS } from "./meta";
import { CIRCLE_USDC, tokenAt, units } from "./tokens";
import type { ChainId, Corridor, Crossing, CrossingStatus, Detail, LiveOverview, Money, ProtocolId, RouteStats, Side, TxHit, TxStatus, WalletPage, WalletRow } from "./types";

const TIMEOUT_MS = 8_000;
const url = () => process.env.SERAPH_API_URL?.replace(/\/+$/, "");

/** True when the site reads the real API. Sample data must not appear anywhere then. */
export const isLiveData = () => !!url();

type ApiLeg = { chain: string; tx_hash: string; block: number | null; time: string | null };
type ApiEvent = ApiLeg & { protocol: string; direction: "source" | "dest"; log_index: number | null; metadata: Record<string, unknown> | null };
type ApiTransfer = {
  correlation_id: string;
  protocol: string;
  status: TxStatus;
  delivery_tracked: boolean;
  finality: { confirmations: number | null; required: number | null; typical_seconds: number } | null;
  source: ApiLeg | null;
  destination: ApiLeg | null;
  dest_chain: string | null;
  sender: string;
  recipient: string | null;
  amount_raw: string | null;
  token_address: string | null;
  received_raw: string | null;
  received_token_address: string | null;
  events: ApiEvent[];
};

/**
 * Undefined when the API answers with one of the `absent` error codes. Any other
 * failure throws. The code is checked, not the status alone: a wrong
 * SERAPH_API_URL also returns 404, and that must not read as "not found".
 */
async function read<T>(path: string, absent: string[]): Promise<T | undefined> {
  const res = await fetch(url() + path, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.ok) return res.json();
  const body = await res.json().catch(() => null);
  if (absent.includes(body?.error?.code)) return undefined;
  throw new Error(`Seraph API returned ${res.status} for ${path.split("/")[2]}`);
}

const fetchTransfers = cache(async (hash: string) =>
  (await read<{ transfers: ApiTransfer[] }>(`/v1/tx/${encodeURIComponent(hash)}`, ["tx_not_found"]))?.transfers,
);

/** Chains the site can name, by EVM chain id. Covers those the indexer only sees from the other side. */
const EVM_IDS: Record<string, ChainId> = {
  1: "ethereum", 10: "optimism", 56: "bsc", 100: "gnosis", 137: "polygon", 324: "zksync", 5000: "mantle",
  8453: "base", 42161: "arbitrum", 43114: "avalanche", 59144: "linea", 81457: "blast", 534352: "scroll",
  999: "hyperevm", 4663: "robinhood",
};

/** Circle's own chain numbers. Source: https://developers.circle.com/cctp/concepts/supported-chains-and-domains */
const DOMAINS: Record<number, string> = {
  0: "Ethereum", 1: "Avalanche", 2: "Optimism", 3: "Arbitrum", 5: "Solana", 6: "Base", 7: "Polygon", 10: "Unichain",
  11: "Linea", 12: "Codex", 13: "Sonic", 14: "World Chain", 15: "Monad", 16: "Sei", 17: "BNB Chain", 18: "XDC",
  19: "HyperEVM", 21: "Ink", 22: "Plume", 25: "Starknet", 26: "Arc", 27: "Stellar", 28: "EDGE", 29: "Injective",
  30: "Morph", 31: "Pharos", 32: "Cronos", 33: "Plasma", 35: "Robinhood Chain", 37: "X Layer",
};
const BY_NAME = Object.fromEntries(Object.entries(CHAINS).map(([id, c]) => [c.name, id as ChainId]));

/** Destinations Across serves that Seraph has no page or logo for. Ids are Across's own. */
const OTHER_CHAINS: Record<string, string> = {
  130: "Unichain", 143: "Monad", 480: "World Chain", 4217: "Tempo", 4326: "MegaETH",
  9745: "Plasma", 5042: "Arc", 57073: "Ink", 728126428: "Tron",
};

/** `ref` is how the event named a chain: an EVM id as text, or a CCTP domain as a number. */
function side(leg: ApiLeg | null, name: string | null, ref: unknown): Side {
  const evmId = typeof ref === "string" ? ref : undefined;
  const domain = typeof ref === "number" ? (DOMAINS[ref] ?? `CCTP domain ${ref}`) : undefined;
  const known = leg?.chain ?? name ?? (evmId ? EVM_IDS[evmId] : domain && (BY_NAME[domain] ?? domain));
  const chain = known && known in CHAINS ? (known as ChainId) : undefined;
  // A chain id is any number the sender typed, so a long one is noise.
  const fallback = evmId && evmId.length <= 12 ? (OTHER_CHAINS[evmId] ?? `Chain ${evmId}`) : "Unknown chain";
  return {
    chain,
    name: chain ? CHAINS[chain].name : (known ?? fallback),
    hash: leg?.tx_hash,
    block: leg?.block ?? undefined,
    url: chain && leg ? CHAINS[chain].txUrl + leg.tx_hash : undefined,
  };
}

function money(chain: string | undefined, raw: unknown, address: unknown, sure?: typeof CIRCLE_USDC): Money | undefined {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return undefined;
  const token = tokenAt(chain, typeof address === "string" ? address : undefined) ?? sure;
  // Without the decimals the raw number would be read as a real amount.
  return token
    ? { text: units(raw, token.decimals, token.symbol), symbol: token.symbol, logo: token.logo, raw, decimals: token.decimals }
    : { text: "Unlisted token", raw };
}

/** What the bridge kept, when both sides are the same asset. */
function cost(sent?: Money, got?: Money): string | undefined {
  if (!sent?.symbol || !got?.symbol || sent.decimals === undefined || got.decimals === undefined) return undefined;
  const asset = (s: string) => s.replace(/^W(?=ETH)/, "").replace(/(\.e|(?<=USDT)0)$/, "");
  if (asset(sent.symbol) !== asset(got.symbol)) return undefined;
  const places = Math.max(sent.decimals, got.decimals);
  const scale = (m: Money) => BigInt(m.raw + "0".repeat(places - m.decimals!));
  const kept = scale(sent) - scale(got);
  return kept < BigInt(0) ? undefined : units(kept.toString(), places, asset(sent.symbol));
}

const at = (time?: string | null) => (time ? Date.parse(time) : undefined);

const EXTRAS: [key: string, label: string, copy?: boolean][] = [
  ["deposit_id", "Deposit ID", true],
  ["relayer", "Relayer", true],
  ["nonce", "CCTP nonce", true],
];

/** Chains where Circle waits 15 to 19 minutes for a standard transfer. */
const SLOW_FINALITY: ChainId[] = ["ethereum", "arbitrum", "optimism", "base"];

const matchedBy = (ts: ApiTransfer[]) => Array.from(new Set(ts.flatMap((t) => t.events.map((e) => e.protocol)))).filter((p): p is ProtocolId => p in PROTOCOLS);

function toCrossing(hash: string, all: ApiTransfer[], index: number): Crossing {
  const t = all[index];
  const meta: Record<string, unknown> = Object.assign({}, ...t.events.map((e) => e.metadata));
  const from = side(t.source, null, meta.origin_chain_id ?? meta.source_domain);
  const to = side(t.destination, t.dest_chain, meta.destination_chain_id ?? meta.destination_domain);
  const key = (s: Side, evmId: unknown) => s.chain ?? (typeof evmId === "string" ? evmId : undefined);
  // CCTP carries USDC alone, except to and from BNB Chain, where it is USYC.
  const usdc = t.protocol === "cctp" && from.chain !== "bsc" && to.chain !== "bsc" ? CIRCLE_USDC : undefined;
  const sent = money(key(from, meta.origin_chain_id), t.amount_raw, t.token_address, usdc);
  const received = money(to.chain, t.received_raw, t.received_token_address, usdc);
  const expected = received ? undefined : money(key(to, meta.destination_chain_id), meta.output_amount, meta.output_token);
  const status: CrossingStatus = t.status === "pending" && !t.delivery_tracked ? "sent" : t.status;

  const details: Detail[] = [{ label: "Sender", value: t.sender, copy: true }];
  if (t.recipient) details.push({ label: "Recipient", value: t.recipient, copy: true });
  if (t.token_address) details.push({ label: `Token on ${from.name}`, value: t.token_address, copy: true });
  const destToken = t.received_token_address ?? meta.output_token;
  if (typeof destToken === "string") details.push({ label: `Token on ${to.name}`, value: destToken, copy: true });
  EXTRAS.forEach(([key, label, copy]) => {
    const value = meta[key];
    if (typeof value === "string") details.push({ label, value, copy });
  });

  return {
    hash,
    index,
    total: all.length,
    protocol: t.protocol in PROTOCOLS ? (t.protocol as ProtocolId) : undefined,
    protocolName: PROTOCOLS[t.protocol as ProtocolId]?.name ?? t.protocol,
    matched: matchedBy(all),
    sender: t.sender,
    status,
    from,
    to,
    sentAt: at(t.source?.time),
    arrivedAt: at(t.destination?.time),
    deadline: typeof meta.fill_deadline === "number" ? meta.fill_deadline * 1000 : undefined,
    slow: t.protocol === "cctp" && Number(meta.min_finality_threshold) > 1000 && !!from.chain && SLOW_FINALITY.includes(from.chain),
    finality: t.finality
      ? { have: t.finality.confirmations ?? undefined, need: t.finality.required ?? undefined, typical: t.finality.typical_seconds * 1000 }
      : undefined,
    sent,
    received,
    expected,
    cost: cost(sent, received ?? expected),
    details,
    events: t.events.map((e) => ({
      side: e.direction,
      protocol: PROTOCOLS[e.protocol as ProtocolId]?.name ?? e.protocol,
      chain: CHAINS[e.chain as ChainId]?.name ?? e.chain,
      hash: e.tx_hash,
      block: e.block ?? undefined,
      logIndex: e.log_index ?? undefined,
      at: at(e.time),
    })),
    json: JSON.stringify(t, null, 2),
  };
}

/** `pick` is a position from 1 or a correlation id. Anything else gives the first transfer. */
export async function getCrossing(hash: string, pick?: string): Promise<Crossing | undefined> {
  const all = await fetchTransfers(hash);
  if (!all?.length) return undefined;
  const byId = all.findIndex((t) => t.correlation_id === pick);
  const i = byId >= 0 ? byId : all[Number(pick) - 1] ? Number(pick) - 1 : 0;
  return toCrossing(hash, all, i);
}

export async function getHit(hash: string): Promise<TxHit | undefined> {
  const c = await getCrossing(hash);
  if (!c) return undefined;
  const route = `${c.from.name} to ${c.to.name}`;
  const amount = (c.sent ?? c.received)?.text;
  return { hash, protocol: c.protocol, status: c.status, text: amount ? `${amount}, ${route}` : route };
}

const same = (a: string | null, b: string) => a !== null && (b.startsWith("0x") ? a.toLowerCase() === b.toLowerCase() : a === b);

function toRow(t: ApiTransfer, arrivalFirst = false): WalletRow {
  const hash = (t.source ?? t.destination)!.tx_hash;
  const c = toCrossing(hash, [t], 0);
  // The side that matters to the reader first, but a listed token beats one that is not.
  const own = arrivalFirst ? [c.received, c.expected, c.sent] : [c.sent, c.received];
  return {
    hash,
    transfer: t.correlation_id,
    protocol: c.protocol,
    protocolName: c.protocolName,
    status: c.status,
    from: c.from,
    to: c.to,
    amount: own.find((m) => m?.symbol) ?? own.find(Boolean),
    at: c.sentAt ?? c.arrivedAt,
  };
}

/** One page of a wallet's transfers, newest first. Undefined when the address or cursor is not valid. */
export const getWalletPage = cache(async (address: string, before?: string, limit = 25): Promise<WalletPage | undefined> => {
  const query = new URLSearchParams({ limit: String(limit), ...(before && { before }) });
  const page = await read<{ address: string; transfers: ApiTransfer[]; next_cursor: string | null }>(
    `/v1/wallet/${encodeURIComponent(address)}?${query}`,
    ["invalid_address", "invalid_cursor"],
  );
  if (!page) return undefined;
  const rows = page.transfers.map((t): WalletRow => {
    const sender = same(t.sender, page.address);
    const role = !sender ? "recipient" : same(t.recipient, page.address) ? "both" : "sender";
    return { ...toRow(t, role === "recipient"), role };
  });
  return { address: page.address, rows, next: page.next_cursor ?? undefined };
});

export const hitOfRow = (r: WalletRow): TxHit => {
  const route = `${r.from.name} to ${r.to.name}`;
  return { hash: r.hash, transfer: r.transfer, protocol: r.protocol, status: r.status, text: r.amount ? `${r.amount.text}, ${route}` : route };
};

type ApiOverview = {
  crossings: number;
  corridors: { source_chain: string; dest_chain: string; crossings: number }[];
  protocols: { protocol: string; crossings: number; last_seen: string | null; median_seconds: number | null }[];
  latest: ApiTransfer[];
  in_motion: ApiTransfer[];
};

/** A protocol nobody has used for this long is not called operational. */
const QUIET_MS = 60 * 60_000;
const ms = (seconds: number | null) => (seconds === null ? undefined : seconds * 1000);

function toOverview(o: ApiOverview, now: number): LiveOverview {
  const both = new Map<string, Corridor>();
  for (const { source_chain, dest_chain, crossings } of o.corridors) {
    const [a, b] = [source_chain, dest_chain].sort() as [ChainId, ChainId];
    if (!(a in CHAINS) || !(b in CHAINS)) continue;
    const c = both.get(a + b) ?? { a, b, size: 0 };
    both.set(a + b, { ...c, size: c.size + crossings });
  }
  const moving = o.in_motion.map((t) => toRow(t));
  // The API orders by the last event; the list shows when each one left.
  const latest = o.latest.map((t) => toRow(t)).sort((p, q) => (q.at ?? 0) - (p.at ?? 0));
  return {
    crossings: o.crossings,
    corridors: Array.from(both.values()),
    latest: latest.slice(0, 5),
    featured: [moving.find((r) => r.status === "pending"), moving.find((r) => r.status === "inflight"), latest.find((r) => r.status === "completed")].filter((r): r is WalletRow => !!r),
    operational: o.protocols.filter((p) => now - (at(p.last_seen) ?? 0) < QUIET_MS).map((p) => p.protocol as ProtocolId),
  };
}

const OVERVIEW_MS = 5_000;
let overview: { at: number; data: Promise<LiveOverview> } | undefined;

/** Shared between visitors for a few seconds: it reads a whole day of events. */
export function getLiveOverview(now: number): Promise<LiveOverview> {
  if (!overview || now - overview.at > OVERVIEW_MS) {
    const data = read<ApiOverview>("/v1/overview", []).then((o) => toOverview(o!, now));
    const entry = { at: now, data };
    overview = entry;
    // A failure must not be served again to the next visitor.
    data.catch(() => overview === entry && (overview = undefined));
  }
  return overview.data;
}

/** How this crossing's route has performed today. Undefined when Seraph cannot read it. */
export async function getRoute(c: Crossing): Promise<RouteStats | undefined> {
  if (!c.protocol || !c.from.chain || !c.to.chain) return undefined;
  const query = new URLSearchParams({ protocol: c.protocol, from: c.from.chain, to: c.to.chain });
  // The crossing itself is what was asked for; this is a footnote to it.
  const r = await read<{ sent_last_hour: number; arrived: number; failed: number; median_seconds: number | null }>(`/v1/route?${query}`, []).catch(() => undefined);
  if (!r) return undefined;
  if (c.status === "sent") return { lastHour: r.sent_last_hour };
  // Only Across has a deadline to miss.
  return { median: ms(r.median_seconds), lastHour: r.sent_last_hour, arrived: r.arrived, failed: c.protocol === "across" ? r.failed : undefined };
}

/** Undefined when the overview cannot be read, which says nothing about the protocol. */
export async function isOperational(id: ProtocolId | undefined, now: number): Promise<boolean | undefined> {
  const o = id && (await getLiveOverview(now).catch(() => undefined));
  return o && o.operational.includes(id!);
}
