/**
 * Deterministic sample data. Stands in for the Seraph API until it exists.
 * Imported only by `api.ts`; nothing else should depend on this file.
 */
import { CHAINS } from "./meta";
import type {
  ChainId,
  Corridor,
  Detail,
  ProtocolId,
  ProtocolStats,
  Stage,
  StageKey,
  TokenSymbol,
  TxDetail,
  TxStatus,
  TxSummary,
} from "./types";

const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;

/** The sample clock advances in 90s windows, so live crossings tick, then begin again. */
const WINDOW = 90 * S;
const anchor = (now: number) => now - (now % WINDOW);

const hex = (seed: string, len: number) => {
  let h = 2166136261;
  let o = "";
  for (const c of Array.from(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  while (o.length < len) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    o += (h >>> 0).toString(16).padStart(8, "0");
  }
  return o.slice(0, len);
};
const mk = (a: string, b: string, len = 64) => `0x${a}${hex(a + b, len - a.length - b.length)}${b}`;
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58 = (a: string, b: string, len: number) => {
  const h = hex(a + b, (len - a.length - b.length) * 2);
  let o = "";
  for (let i = 0; i < h.length; i += 2) o += B58[parseInt(h.slice(i, i + 2), 16) % 58];
  return a + o + b;
};
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const num = (seed: string, min: number, max: number) => min + (parseInt(hex(seed, 7), 16) % (max - min));

export const WALLET = mk("9f3a", "9f2a", 40);
export const WALLET_ENS = "wraith.eth";
const STRANGER = mk("51c8", "e07b", 40);
const SOL_RECIPIENT = "Bk7qXw3nTzVd5mR9eLsYc4uHpG8aJf2KtWv6NxQo1DrE";
const ETH_USD = 2600;

const stats = (
  id: ProtocolId, vol: number, crossings: number, medianSeconds: number,
  successRate: number, perHour: number, stuck: number, degraded?: boolean,
): ProtocolStats => ({ id, volumeUsd: vol * 1e6, crossings, medianSeconds, successRate, perHour, stuck, degraded });
export const PROTOCOL_STATS: ProtocolStats[] = [
  stats("layerzero-v2", 41.8, 3284, 38, 99.7, 487, 0),
  stats("wormhole", 33.6, 2561, 950, 99.4, 64, 1),
  stats("cctp", 31.2, 1418, 792, 99.9, 22, 0),
  stats("stargate", 24.9, 1902, 64, 99.1, 31, 2),
  stats("across", 22.4, 2105, 4, 99.8, 96, 0),
  stats("axelar", 9.7, 893, 140, 98.9, 37, 0),
  stats("hop", 2.1, 462, 1300, 96.1, 17, 3, true),
  stats("connext", 1.0, 222, 95, 98.7, 9, 0),
];
const median = (p: ProtocolId) => PROTOCOL_STATS.find((s) => s.id === p)!.medianSeconds;

const c = (a: ChainId, b: ChainId, m: number): Corridor => ({ a, b, size: m * 1e6 });
export const CORRIDORS: Corridor[] = [
  c("arbitrum", "base", 26), c("ethereum", "arbitrum", 21), c("ethereum", "base", 19),
  c("ethereum", "solana", 17), c("ethereum", "optimism", 12), c("optimism", "base", 9),
  c("base", "solana", 8), c("ethereum", "bsc", 8), c("polygon", "ethereum", 7),
  c("ethereum", "avalanche", 6.5), c("arbitrum", "optimism", 6), c("polygon", "arbitrum", 4.5),
  c("linea", "ethereum", 4), c("solana", "bsc", 3.5), c("ethereum", "zksync", 3),
  c("ethereum", "scroll", 2.4), c("arbitrum", "avalanche", 2.4), c("mantle", "ethereum", 2.2),
  c("polygon", "bsc", 2.2), c("base", "blast", 1.6), c("gnosis", "ethereum", 1.4),
];

/** Sample rows hold an age; `at(now)` turns it into a timestamp. */
type Row = Omit<TxSummary, "sentAt"> & { age: number };
const row = (
  age: number, protocol: ProtocolId, source: ChainId, dest: ChainId,
  amount: number, token: TokenSymbol, status: TxStatus, hash: string,
): Row => ({ age, protocol, source, dest, amount, token, status, hash, usd: token === "ETH" ? amount * ETH_USD : amount });
const at = ({ age, ...r }: Row, now: number): TxSummary => ({ ...r, sentAt: anchor(now) - age });

const NAMED: Row[] = [
  row(75 * S, "layerzero-v2", "arbitrum", "base", 12500, "USDC", "completed", mk("4a3f", "8b2c")),
  row(8 * M + 12 * S, "cctp", "ethereum", "avalanche", 50000, "USDC", "pending", mk("b81e", "03d7")),
  row(14 * M + 22 * S, "wormhole", "ethereum", "solana", 4.2, "ETH", "inflight", mk("e27c", "5a90")),
  row(6 * H, "stargate", "base", "polygon", 950, "USDC", "failed", mk("71d0", "c4ee")),
  row(18 * H, "cctp", "polygon", "ethereum", 25000, "USDC", "completed", mk("0c95", "7f12")),
  row(27 * H, "axelar", "ethereum", "avalanche", 3100, "USDC", "completed", mk("d3a6", "91bb")),
  row(39 * H, "hop", "arbitrum", "optimism", 1.5, "ETH", "completed", mk("58f4", "2e07")),
  row(56 * H, "connext", "optimism", "base", 1200, "USDT", "completed", mk("a90b", "d635")),
  row(72 * H, "layerzero-v2", "base", "arbitrum", 5800, "USDC", "completed", mk("36ce", "f81a")),
  row(89 * H, "across", "optimism", "arbitrum", 800, "USDT", "completed", mk("c7e2", "40d9")),
  row(106 * H, "cctp", "ethereum", "optimism", 10000, "USDC", "completed", mk("1fb8", "a6c3")),
  row(116 * H, "across", "ethereum", "base", 0.8, "ETH", "completed", mk("8d41", "5eb0")),
];

/** Older crossings that bring the wallet to 147 across 13 weeks. */
const HISTORY: Row[] = (() => {
  const r = rng(41);
  const left: [ProtocolId, number][] = [
    ["layerzero-v2", 36], ["cctp", 28], ["across", 24], ["stargate", 18],
    ["wormhole", 13], ["hop", 8], ["axelar", 6], ["connext", 2],
  ];
  const bag = left.flatMap(([p, n]) => Array<ProtocolId>(n).fill(p));
  const routes: [ChainId, ChainId, number][] = [
    ["arbitrum", "base", 38], ["ethereum", "optimism", 22], ["optimism", "arbitrum", 19], ["polygon", "ethereum", 14],
    ["ethereum", "base", 12], ["base", "arbitrum", 9], ["avalanche", "ethereum", 8], ["base", "optimism", 7],
  ];
  const total = routes.reduce((a, x) => a + x[2], 0);
  const weeks = [7, 14, 13, 14, 12, 13, 10, 12, 9, 10, 7, 8, 6];
  const out: Row[] = [];
  weeks.forEach((n, w) => {
    for (let i = 0; i < n; i++) {
      const p = bag.splice(Math.floor(r() * bag.length), 1)[0];
      let k = r() * total;
      const [a, b] = routes.find((x) => (k -= x[2]) < 0) ?? routes[0];
      const eth = p !== "cctp" && r() < 0.3;
      const amount = eth ? Math.round((0.1 + r() * 1.6) * 100) / 100 : Math.round(60 + r() * r() * 3400);
      const age = w === 0 ? 5 * D + (i + r()) * ((1.9 * D) / n) : w * 7 * D + (i + r()) * ((7 * D) / n);
      out.push(row(age, p, a, b, amount, eth ? "ETH" : "USDC", r() < 0.03 ? "failed" : "completed", mk(hex(`w${w}i${i}`, 4), hex(`e${w}x${i}`, 4))));
    }
  });
  return out.sort((x, y) => x.age - y.age);
})();

const FEED: Row[] = [
  row(4 * S, "across", "optimism", "base", 0.35, "ETH", "completed", mk("5d7e", "aa19")),
  row(6 * S, "wormhole", "solana", "ethereum", 18400, "USDC", "pending", b58("4vJ9k", "Ls8c", 88)),
  row(9 * S, "layerzero-v2", "bsc", "ethereum", 2150, "USDT", "inflight", mk("ee04", "7bd1")),
  row(11 * S, "stargate", "mantle", "ethereum", 7000, "USDC", "inflight", mk("2c6a", "e093")),
  row(15 * S, "across", "linea", "ethereum", 1.1, "ETH", "completed", mk("b3f9", "64c7")),
];

const WALLET_ROWS = [...NAMED, ...HISTORY];
const BY_HASH = new Map([...WALLET_ROWS, ...FEED].map((r) => [r.hash, r]));
const FEED_HASHES = new Set(FEED.map((r) => r.hash));

export const walletRows = (now: number) => WALLET_ROWS.map((r) => at(r, now));
export const feedRows = (now: number) => FEED.map((r) => at(r, now));
export const summaryOf = (hash: string, now: number) => {
  const r = BY_HASH.get(hash);
  return r && at(r, now);
};

/* ---------- full detail ---------- */
const KEYS: StageKey[] = ["sign", "finalize", "attest", "relay", "execute", "settle"];
const SPLIT = [0, 0.12, 0.32, 0.53, 0.85, 1];
type Patch = Partial<TxDetail> & { notes?: string[]; offsets?: number[]; facts?: Record<number, Stage["facts"]> };

function patchFor(tx: TxSummary, now: number): Patch {
  const run = now - tx.sentAt;
  if (tx.hash === NAMED[0].hash)
    return {
      variant: "Sent through Stargate", sourceBlock: 234891422, destBlock: 18247103, destHash: mk("6c1d", "b9c4"),
      feeUsd: 0.32, feeNative: "0.000123 ETH", offsets: [0, 4, 11, 18, 29, 34],
      notes: ["Sender locked 12,500 USDC", "Arbitrum block accepted", "1 of 1 verifiers signed", "Executor picked up the message", "lzReceive called on Base", "12,500 USDC credited"],
      facts: { 1: [{ label: "Confirmations", value: "15 of 15" }], 4: [{ label: "Gas used", value: "187,422" }] },
      details: [
        { label: "Source token contract", value: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", copy: true },
        { label: "Destination token contract", value: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", copy: true },
        { label: "Message ID", value: mk("2ab7", "8a3f"), copy: true },
        { label: "Nonce", value: "8,247" },
        { label: "Source gas", value: "0.000041 ETH ($0.11)" },
        { label: "LayerZero message fee", value: "0.000082 ETH ($0.21)" },
      ],
    };
  if (tx.hash === NAMED[2].hash)
    return {
      variant: "Token Bridge", sourceBlock: 22774310, destNote: "Awaiting redemption", recipient: SOL_RECIPIENT,
      feeUsd: 3.41, feeNative: "0.001312 ETH", offsets: [0, 790, 804],
      notes: ["Sender locked 4.20 ETH", "Ethereum epoch finalized", "13 of 19 Guardians signed", "Relayer is carrying the VAA", "Redeem on Solana", "Credit 4.20 WETH"],
      details: [
        { label: "VAA sequence", value: "412,906" },
        { label: "Emitter", value: "0x3ee18B2214AFF97000D974cf647E7C347E8fa585", copy: true },
        { label: "Consistency level", value: "Finalized", kind: "text" },
        { label: "Guardian signatures", value: "13 of 19 (quorum reached)", kind: "text" },
      ],
    };
  if (tx.hash === NAMED[1].hash) {
    const have = Math.min(64, Math.floor(run / (12 * S)));
    return {
      variant: "Burn and mint", sourceBlock: 22774340, confirmations: { have, need: 65 }, feeUsd: 2.18, feeNative: "0.000838 ETH",
      notes: ["Sender burned 50,000 USDC", `About ${Math.max(1, Math.ceil(((65 - have) * 12) / 60))}m to finality`, "Circle signs the burn", "Carry the attestation", "Call receiveMessage", "Mint 50,000 USDC"],
      details: [
        { label: "Source domain", value: "0, Ethereum", kind: "text" },
        { label: "Destination domain", value: "1, Avalanche", kind: "text" },
        { label: "Message hash", value: mk("77c0", "be24"), copy: true },
        { label: "Attestation", value: "Not issued until finality", kind: "text" },
      ],
    };
  }
  if (tx.hash === NAMED[3].hash)
    return {
      variant: "Unified liquidity", sourceBlock: 18236614, destBlock: 73118206, destHash: mk("e8f2", "1d6a"),
      feeUsd: 0.27, feeNative: "0.000104 ETH", offsets: [0, 3, 14, 31, 52],
      notes: ["Sender locked 950 USDC", "Base block accepted", "2 of 2 verifiers signed", "Executor picked up the message", "Reverted: SlippageTooHigh", "950 USDC not credited"],
      facts: { 4: [{ label: "Gas used", value: "184,220 of 200,000" }] },
      details: [
        { label: "Failed call", value: "lzReceive()" },
        { label: "Revert reason", value: "SlippageTooHigh(949.21, 949.50)" },
        { label: "Gas used", value: "184,220 of 200,000" },
        { label: "Message ID", value: mk("d014", "66f9"), copy: true },
      ],
      recovery: {
        title: "Retry the delivery to release the funds",
        body: "The price moved past the sender's limit, so Polygon rejected the final call. The message stays valid, and any wallet can run it again. You pay Polygon gas only.",
        label: "Retry on Stargate", href: "https://stargate.finance/", revertData: "SlippageTooHigh(949.21, 949.50)",
      },
    };
  return {};
}

export function detailOf(hash: string, now: number): TxDetail | undefined {
  const tx = summaryOf(hash, now);
  if (!tx) return;
  const { notes: ownNotes, offsets: ownOffsets, facts, details = [], ...patch } = patchFor(tx, now);
  const med = median(tx.protocol);
  const a = CHAINS[tx.source].name;
  const b = CHAINS[tx.dest].name;
  const amt = `${tx.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${tx.token}`;
  // Runtime varies around the median, but never past a sample crossing's age.
  const took = Math.min(Math.max(3, med * (0.75 + num(hash, 0, 50) / 100)), Math.max(3, (now - tx.sentAt) / S));
  const offsets = ownOffsets ?? SPLIT.map((f) => Math.round(f * took));

  const run = (now - tx.sentAt) / S;
  const doneCount =
    tx.status === "completed" ? 6
    : tx.status === "failed" ? 4
    : tx.status === "pending" ? 1
    : ownOffsets ? ownOffsets.length
    : 3;
  const live = tx.status === "pending" || tx.status === "inflight";
  const notes = ownNotes ?? [
    `Sender locked ${amt}`,
    doneCount > 1 ? `${a} block accepted` : `${a} is confirming the block`,
    doneCount > 2 ? "Message verified" : "Verify the message",
    doneCount > 3 ? "Relayer delivered the message" : doneCount === 3 ? "Relayer is carrying the message" : "Carry the message",
    tx.status === "failed" ? `Reverted on ${b}` : doneCount > 4 ? `Message executed on ${b}` : `Run the message on ${b}`,
    tx.status === "failed" ? `${amt} not credited` : doneCount > 5 ? `${amt} credited` : `Credit ${amt}`,
  ];
  // Stages of a generic live crossing are squeezed into the time already elapsed.
  const when = (i: number) => tx.sentAt + (live && !ownOffsets ? Math.min(offsets[i], run * SPLIT[i]) : offsets[i]) * S;
  const stages: Stage[] = KEYS.map((key, i) => {
    const base = { key, note: notes[i], facts: facts?.[i] };
    if (i < doneCount) return { ...base, state: "done", at: when(i) };
    if (i > doneCount) return { ...base, state: "upcoming" };
    if (tx.status === "failed") return { ...base, state: "failed", at: when(i) };
    if (tx.status === "pending")
      return { ...base, state: "waiting", at: tx.sentAt, progress: patch.confirmations && `${patch.confirmations.have} of ${patch.confirmations.need} blocks` };
    return { ...base, state: "active", at: when(i - 1) };
  });

  const sender = FEED_HASHES.has(hash) ? (tx.source === "solana" ? SOL_RECIPIENT : STRANGER) : WALLET;
  const recipient = patch.recipient ?? (tx.dest === "solana" ? SOL_RECIPIENT : tx.source === "solana" ? STRANGER : sender);
  const fee = num(hash + "fee", 12, 480) / 100;
  const generic: Detail[] = [{ label: "Message ID", value: mk(hex(hash, 4), hex(`${hash}m`, 4)), copy: true }];
  const landed = tx.status === "completed";
  return {
    ...tx,
    variant: "Token transfer",
    sourceBlock: num(hash + "s", 18e6, 23e7),
    destBlock: landed ? num(hash + "d", 18e6, 23e7) : undefined,
    destHash: landed ? (tx.dest === "solana" ? b58("3x", "Qp", 88) : mk(hex(`${hash}d`, 4), hex(`${hash}t`, 4))) : undefined,
    destNote: live ? "No transaction yet" : undefined,
    feeUsd: fee,
    feeNative: `${(fee / ETH_USD).toFixed(6)} ETH`,
    medianSeconds: med,
    ...patch,
    sender,
    recipient,
    stages,
    details: [
      { label: "Sender", value: sender, copy: true },
      { label: "Recipient", value: recipient, copy: true },
      { label: "Token", value: tx.token, kind: "token" },
      ...(details.length ? details : generic),
    ],
  };
}
