import { CHAIN_IDS, PROTOCOL_IDS, STATUS_IDS } from "./meta";
import type { WalletFilter } from "./types";

type Params = Record<string, string | string[] | undefined>;

/** Filters live in the address, e.g. ?status=pending,inflight&chain=base, so a filtered view can be shared. */
export function readFilter(params: Params): WalletFilter {
  const pick = <T extends string>(key: string, allowed: T[]) => {
    const asked = String(params[key] ?? "").split(",");
    return allowed.filter((x) => asked.includes(x));
  };
  return { status: pick("status", STATUS_IDS), protocol: pick("protocol", PROTOCOL_IDS), chain: pick("chain", CHAIN_IDS) };
}

export const isFiltered = (f: WalletFilter) => f.status.length + f.protocol.length + f.chain.length > 0;

export function filterQuery(f: WalletFilter, show?: number) {
  const parts = (["status", "protocol", "chain"] as const).filter((k) => f[k].length).map((k) => `${k}=${f[k].join(",")}`);
  if (show) parts.push(`show=${show}`);
  return parts.length ? `?${parts.join("&")}` : "";
}
