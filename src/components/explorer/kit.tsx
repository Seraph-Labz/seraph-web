import { ArrowRight, CircleCheck, CircleDashed, Hourglass, OctagonX, Orbit, TriangleAlert, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ago, amount, short, stamp, usd } from "@/lib/explorer/format";
import { CHAINS, PROTOCOLS, STATUS_LABEL } from "@/lib/explorer/meta";
import type { ChainId, CrossingStatus, ProtocolId, TxSummary } from "@/lib/explorer/types";

/** Logos are decorative: the name always sits beside them. */
export const Mark = ({ src, size }: { src: string; size: number }) => (
  <Image className="mk" src={src} alt="" width={size} height={size} style={{ width: size, height: size }} />
);
export const ChainMark = ({ id, size = 20 }: { id: ChainId; size?: number }) => <Mark src={CHAINS[id].logo} size={size} />;
export const ProtocolMark = ({ id, size = 24 }: { id: ProtocolId; size?: number }) => <Mark src={PROTOCOLS[id].logo} size={size} />;

export const STATUS_ICON: Record<CrossingStatus, LucideIcon> = {
  sent: CircleDashed,
  completed: CircleCheck,
  inflight: Orbit,
  pending: Hourglass,
  failed: OctagonX,
};
export function StatusBadge({ status, big }: { status: CrossingStatus; big?: boolean }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={`badge b-${status}${big ? " big" : ""}`}>
      <Icon size={big ? 20 : 14} aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** `none`: Seraph has nothing recent to judge by, which is not a fault. */
export const Health = ({ degraded, none }: { degraded?: boolean; none?: boolean }) =>
  none ? (
    <span className="hl quiet"><CircleDashed size={14} aria-hidden="true" />No recent data</span>
  ) :   degraded ? (
    <span className="hl warn"><TriangleAlert size={14} aria-hidden="true" />Degraded</span>
  ) : (
    <span className="hl"><CircleCheck size={14} aria-hidden="true" />Operational</span>
  );

export const Route = ({ source, dest, size = 20 }: { source: ChainId; dest: ChainId; size?: number }) => (
  <span className="route">
    <ChainMark id={source} size={size} />
    {CHAINS[source].name}
    <ArrowRight size={14} aria-label="to" />
    <ChainMark id={dest} size={size} />
    {CHAINS[dest].name}
  </span>
);

/** The one crossing row: a table on desktop, a stacked list on small screens. */
export function TxList({ rows, now, dated = false, label }: { rows: TxSummary[]; now: number; dated?: boolean; label: string }) {
  return (
    <>
      <table className="tb">
        <caption className="vh">{label}</caption>
        <thead>
          <tr>
            <th scope="col">{dated ? "Time (UTC)" : "Seen"}</th>
            <th scope="col">Transaction</th>
            <th scope="col">Protocol</th>
            <th scope="col">Route</th>
            <th scope="col" className="r">Amount</th>
            <th scope="col" className="r">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.hash}>
              <td className="two">
                <b>{ago(t.sentAt, now)}</b>
                {dated && <small className="m">{stamp(t.sentAt)}</small>}
              </td>
              <td><Link prefetch={false} className="go m" href={`/tx/${t.hash}`}>{short(t.hash)}</Link></td>
              <td><span className="pr"><ProtocolMark id={t.protocol} /><b>{PROTOCOLS[t.protocol].name}</b></span></td>
              <td><Route source={t.source} dest={t.dest} /></td>
              <td className="two r">
                <b className="m">{amount(t)}</b>
                {dated && <small className="m">{usd(t.usd)}</small>}
              </td>
              <td className="r"><StatusBadge status={t.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mtx" aria-label={label}>
        {rows.map((t) => (
          <li key={t.hash}>
            <Link prefetch={false} href={`/tx/${t.hash}`}>
              <ProtocolMark id={t.protocol} size={36} />
              <span>
                <span className="m">{amount(t)}</span>
                <small>{CHAINS[t.source].name}<ArrowRight size={12} aria-label="to" />{CHAINS[t.dest].name}</small>
              </span>
              <span className="r"><StatusBadge status={t.status} /><small>{ago(t.sentAt, now)}</small></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
