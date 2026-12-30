import { PROTOCOL_LOGOS } from "@public";

import type { ChainId, CrossingStatus, ProtocolId, StageKey, TokenSymbol, TxStatus } from "./types";

export const EXPLORER_HOME = "/explore";
export const GITHUB_URL = "https://github.com/Seraph-Labz";
export const X_URL = "https://x.com/Seraph_xyz";

export const PROTOCOLS: Record<ProtocolId, { name: string; logo: string }> = {
  "layerzero-v2": { name: "LayerZero", logo: PROTOCOL_LOGOS.layerzero },
  wormhole: { name: "Wormhole", logo: PROTOCOL_LOGOS.wormhole },
  cctp: { name: "Circle CCTP", logo: PROTOCOL_LOGOS.cctp },
  stargate: { name: "Stargate", logo: PROTOCOL_LOGOS.stargate },
  across: { name: "Across", logo: PROTOCOL_LOGOS.across },
  axelar: { name: "Axelar", logo: PROTOCOL_LOGOS.axelar },
  hop: { name: "Hop", logo: PROTOCOL_LOGOS.hop },
  connext: { name: "Connext", logo: PROTOCOL_LOGOS.connext },
};
/** `transfer` is a correlation id, needed only when a transaction may hold several. */
export const txHref = (t: { hash: string; transfer?: string }) =>
  `/tx/${t.hash}${t.transfer ? `?transfer=${encodeURIComponent(t.transfer)}` : ""}`;

export const PROTOCOL_IDS = Object.keys(PROTOCOLS) as ProtocolId[];

const chain = (name: string, file: string, txUrl: string) => ({
  name,
  logo: `/assets/chains/${file}.svg`,
  txUrl,
});
export const CHAINS: Record<ChainId, { name: string; logo: string; txUrl: string }> = {
  ethereum: chain("Ethereum", "ethereum", "https://etherscan.io/tx/"),
  arbitrum: chain("Arbitrum", "arbitrum", "https://arbiscan.io/tx/"),
  base: chain("Base", "base", "https://basescan.org/tx/"),
  optimism: chain("Optimism", "optimism", "https://optimistic.etherscan.io/tx/"),
  polygon: chain("Polygon", "polygon", "https://polygonscan.com/tx/"),
  avalanche: chain("Avalanche", "avalanche", "https://snowtrace.io/tx/"),
  solana: chain("Solana", "solana", "https://solscan.io/tx/"),
  bsc: chain("BNB Chain", "bnb-chain", "https://bscscan.com/tx/"),
  linea: chain("Linea", "linea", "https://lineascan.build/tx/"),
  scroll: chain("Scroll", "scroll", "https://scrollscan.com/tx/"),
  zksync: chain("zkSync", "zksync", "https://explorer.zksync.io/tx/"),
  blast: chain("Blast", "blast", "https://blastscan.io/tx/"),
  mantle: chain("Mantle", "mantle", "https://mantlescan.xyz/tx/"),
  gnosis: chain("Gnosis", "gnosis", "https://gnosisscan.io/tx/"),
  hyperevm: chain("HyperEVM", "hyperevm", "https://hyperevmscan.io/tx/"),
  robinhood: chain("Robinhood Chain", "robinhood", "https://robinhoodchain.blockscout.com/tx/"),
};
export const CHAIN_IDS = Object.keys(CHAINS) as ChainId[];

export const TOKENS: Record<TokenSymbol, string> = {
  USDC: "/assets/tokens/usdc.svg",
  USDT: "/assets/tokens/usdt.svg",
  ETH: "/assets/tokens/eth.svg",
};

export const STATUS_LABEL: Record<CrossingStatus, string> = {
  sent: "Sent",
  completed: "Confirmed",
  inflight: "In-Flight",
  pending: "Pending",
  failed: "Failed",
};
export const STATUS_IDS: TxStatus[] = ["completed", "inflight", "pending", "failed"];

export const STAGE_VERBS: Record<StageKey, { base: string; doing: string; done: string; failed: string }> = {
  sign: { base: "Sign", doing: "Signing", done: "Signed", failed: "Signature failed" },
  finalize: { base: "Finalize", doing: "Finalizing", done: "Finalized", failed: "Finality failed" },
  attest: { base: "Attest", doing: "Attesting", done: "Attested", failed: "Attestation failed" },
  relay: { base: "Relay", doing: "Relaying", done: "Relayed", failed: "Relay failed" },
  execute: { base: "Execute", doing: "Executing", done: "Executed", failed: "Execution failed" },
  settle: { base: "Settle", doing: "Settling", done: "Settled", failed: "Settlement failed" },
};
