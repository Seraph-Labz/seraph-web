import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CrossingView } from "@/components/explorer/crossing-view";
import { Remember } from "@/components/explorer/recent";
import { Reveal } from "@/components/explorer/states";
import { TxView } from "@/components/explorer/tx-view";
import { getProtocol, getTransaction } from "@/lib/explorer/api";
import { amount, short } from "@/lib/explorer/format";
import { getCrossing, getRoute, isLiveData, isOperational } from "@/lib/explorer/live";
import { CHAINS, PROTOCOLS, STATUS_LABEL } from "@/lib/explorer/meta";
import { readQuery } from "@/lib/explorer/query";

export const dynamic = "force-dynamic";
type Props = { params: { hash: string }; searchParams: { transfer?: string | string[] } };

/** `?transfer=` picks one of several transfers, by position or by correlation id. */
function crossing({ params, searchParams }: Props) {
  const q = readQuery(params.hash);
  return q.kind === "tx" ? getCrossing(q.id, [searchParams.transfer].flat()[0]) : undefined;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  if (isLiveData()) {
    // A failure is reported by the page itself, through error.tsx.
    const c = await Promise.resolve(crossing(props)).catch(() => null);
    if (c === null) return { title: "Transaction" };
    if (!c) return { title: "Transaction not found" };
    const route = `${c.from.name} to ${c.to.name}`;
    const what = (c.sent ?? c.received)?.symbol ? `${(c.sent ?? c.received)!.text}, ${route}` : route;
    return { title: `${STATUS_LABEL[c.status]}: ${what}`, description: `${what} through ${c.protocolName}. Transaction ${short(c.hash)}.` };
  }
  const tx = await getTransaction(props.params.hash, Date.now());
  if (!tx) return { title: "Transaction not found" };
  const route = `${amount(tx, true)}, ${CHAINS[tx.source].name} to ${CHAINS[tx.dest].name}`;
  return { title: `${STATUS_LABEL[tx.status]}: ${route}`, description: `${route} through ${PROTOCOLS[tx.protocol].name}. Transaction ${short(tx.hash)}.` };
}

export default async function TxPage(props: Props) {
  if (isLiveData()) {
    const c = await crossing(props);
    if (!c) notFound();
    const now = Date.now();
    const [route, operational] = await Promise.all([getRoute(c), isOperational(c.protocol, now)]);
    return (
      <Reveal id={props.params.hash} matched={c.matched}>
        <Remember id={c.hash} />
        <CrossingView key={c.index} c={c} route={route} operational={operational} serverNow={now} />
      </Reveal>
    );
  }
  const now = Date.now();
  const tx = await getTransaction(props.params.hash, now);
  if (!tx) notFound();
  return (
    <Reveal id={props.params.hash} matched={[tx.protocol]}>
      <Remember id={tx.hash} />
      <TxView tx={tx} protocol={await getProtocol(tx.protocol)} serverNow={now} />
    </Reveal>
  );
}
