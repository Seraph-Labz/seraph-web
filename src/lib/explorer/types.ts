/**
 * Explorer domain types.
 * Status values, protocol ids and chain ids mirror `seraph/shared/src/types.rs`
 * so the sample data can be swapped for the real API without touching the UI.
 */
export type TxStatus = "pending" | "inflight" | "completed" | "failed";

export type ProtocolId =
  | "layerzero-v2"
  | "wormhole"
  | "cctp"
  | "stargate"
  | "across"
  | "axelar"
  | "hop"
  | "connext";

export type ChainId =
  | "ethereum"
  | "arbitrum"
  | "base"
  | "optimism"
  | "polygon"
  | "avalanche"
  | "solana"
  | "bsc"
  | "linea"
  | "scroll"
  | "zksync"
  | "blast"
  | "mantle"
  | "gnosis"
  | "hyperevm"
  | "robinhood";

export type TokenSymbol = "USDC" | "USDT" | "ETH";

/** One row in any list of crossings. */
export type TxSummary = {
  hash: string;
  protocol: ProtocolId;
  source: ChainId;
  dest: ChainId;
  amount: number;
  token: TokenSymbol;
  usd: number;
  status: TxStatus;
  /** Epoch milliseconds. */
  sentAt: number;
};

export type StageKey = "sign" | "finalize" | "attest" | "relay" | "execute" | "settle";

/** done: lit. active: violet. waiting: amber. upcoming: unlit. failed: crossed out. */
export type StageState = "done" | "active" | "waiting" | "upcoming" | "failed";

export type Fact = { label: string; value: string };

export type Stage = {
  key: StageKey;
  state: StageState;
  note: string;
  /** When the stage finished, failed or, if still running, began. */
  at?: number;
  /** Replaces the running time while a stage is active, e.g. "41 of 65 blocks". */
  progress?: string;
  facts?: Fact[];
};

export type Detail = { label: string; value: string; kind?: "mono" | "text" | "token"; copy?: boolean };

export type TxDetail = TxSummary & {
  variant: string;
  destHash?: string;
  sourceBlock: number;
  destBlock?: number;
  destNote?: string;
  sender: string;
  recipient: string;
  feeUsd: number;
  feeNative: string;
  medianSeconds: number;
  stages: Stage[];
  confirmations?: { have: number; need: number };
  details: Detail[];
  recovery?: { title: string; body: string; label: string; href: string; revertData: string };
};

export type ProtocolStats = {
  id: ProtocolId;
  volumeUsd: number;
  crossings: number;
  medianSeconds: number;
  successRate: number;
  perHour: number;
  stuck: number;
  degraded?: boolean;
};

/** `size` is dollars in the sample data and a number of crossings in the real data. */
export type Corridor = { a: ChainId; b: ChainId; size: number };

export type Overview = {
  volumeUsd: number;
  crossings: number;
  corridors: Corridor[];
  latest: TxSummary[];
  featured: TxSummary[];
  protocols: ProtocolStats[];
};

export type WalletFilter = { status: TxStatus[]; protocol: ProtocolId[]; chain: ChainId[] };

export type WalletSummary = {
  address: string;
  ens?: string;
  crossings: number;
  thisWeek: number;
  valueUsd: number;
  inMotionUsd: number;
  inFlight: number;
  pending: number;
  last?: TxSummary;
  /** 13 buckets, oldest first. */
  weeks: number[];
  byProtocol: { id: ProtocolId; count: number }[];
  routes: { source: ChainId; dest: ChainId; count: number }[];
};

/** `sent`: it left, and Seraph cannot see this route's arrivals. Says less than `pending`. */
export type CrossingStatus = TxStatus | "sent";

/** One end of a real crossing. `chain` is absent when the site has no name or logo for it. */
export type Side = { chain?: ChainId; name: string; hash?: string; block?: number; url?: string };

/** The bridge's wait on the source chain. Blocks are absent when it counts another chain's. */
export type Finality = { have?: number; need?: number; typical: number };

/**
 * A protocol between two chains over the last 24 hours. Times are milliseconds.
 * `arrived` is absent when Seraph cannot see arrivals on the route, and `failed`
 * when it cannot tell a failed transfer from a late one.
 */
export type RouteStats = { median?: number; lastHour: number; arrived?: number; failed?: number };

/** `text` is ready to show. The token fields are absent when the token is not listed. */
export type Money = { text: string; raw: string; symbol?: string; decimals?: number; logo?: string };

export type CrossingEvent = {
  side: "source" | "dest";
  protocol: string;
  chain: string;
  hash: string;
  block?: number;
  logIndex?: number;
  at?: number;
};

/** A transfer as the Seraph API reports it. Anything optional is unknown, not zero. */
export type Crossing = {
  hash: string;
  /** Position among the transfers this transaction made. */
  index: number;
  total: number;
  protocol?: ProtocolId;
  protocolName: string;
  /** Every protocol that logged something in this transaction. */
  matched: ProtocolId[];
  sender: string;
  status: CrossingStatus;
  from: Side;
  to: Side;
  sentAt?: number;
  arrivedAt?: number;
  /** After this the bridge refunds the sender instead of delivering. */
  deadline?: number;
  finality?: Finality;
  /** Sent through CCTP to wait for full finality: minutes, where its fast mode takes seconds. */
  slow: boolean;
  sent?: Money;
  received?: Money;
  expected?: Money;
  cost?: string;
  details: Detail[];
  events: CrossingEvent[];
  json: string;
};

/** One real transfer in a list. `role` is what the wallet did in it, in a wallet's history. */
export type WalletRow = {
  hash: string;
  transfer: string;
  role?: "sender" | "recipient" | "both";
  protocol?: ProtocolId;
  protocolName: string;
  status: CrossingStatus;
  from: Side;
  to: Side;
  amount?: Money;
  at?: number;
};

/** The real explorer home: the last 24 hours. */
export type LiveOverview = {
  crossings: number;
  corridors: Corridor[];
  latest: WalletRow[];
  /** One transfer in each state, where there is one. */
  featured: WalletRow[];
  /** Protocols seen moving something in the last hour. */
  operational: ProtocolId[];
};

/** `next` continues the list with older transfers. */
export type WalletPage = { address: string; rows: WalletRow[]; next?: string };

/** A transaction as a search suggestion. `transfer` picks one when it made several. */
export type TxHit = { hash: string; transfer?: string; protocol?: ProtocolId; status: CrossingStatus; text: string };

export type LookupResult =
  | { kind: "tx"; id: string; tx: TxHit }
  | { kind: "wallet"; id: string; address: string; ens?: string; latest: TxHit[] }
  /** An ENS name, which the real API cannot resolve yet. */
  | { kind: "closed"; id: string }
  | { kind: "none"; id: string };
