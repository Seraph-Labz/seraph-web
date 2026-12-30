import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ago, short, stamp } from "@/lib/explorer/format";
import { txHref } from "@/lib/explorer/meta";
import type { Side, WalletRow } from "@/lib/explorer/types";

import { ChainMark, ProtocolMark, StatusBadge } from "./kit";

const ROLE: Record<NonNullable<WalletRow["role"]>, string> = { sender: "Sent by this wallet", recipient: "Sent to this wallet", both: "Sent to itself" };

const Chain = ({ side }: { side: Side }) => <>{side.chain && <ChainMark id={side.chain} />}{side.name}</>;
const amountOf = (r: WalletRow) => r.amount?.text ?? "Amount unknown";

/** Real transfers: a table on desktop, a stacked list on small screens. */
export function LiveList({ rows, now, dated = false, label }: { rows: WalletRow[]; now: number; dated?: boolean; label: string }) {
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
          {rows.map((r) => (
            <tr key={r.hash + r.transfer}>
              <td className="two">{r.at !== undefined && <><b>{ago(r.at, now)}</b>{dated && <small className="m">{stamp(r.at)}</small>}</>}</td>
              <td><Link prefetch={false} className="go m" href={txHref(r)}>{short(r.hash)}</Link></td>
              <td><span className="pr">{r.protocol && <ProtocolMark id={r.protocol} />}<b>{r.protocolName}</b></span></td>
              <td><span className="route"><Chain side={r.from} /><ArrowRight size={14} aria-label="to" /><Chain side={r.to} /></span></td>
              <td className="two r"><b className={r.amount?.symbol ? "m" : undefined}>{amountOf(r)}</b>{r.role && <small>{ROLE[r.role]}</small>}</td>
              <td className="r"><StatusBadge status={r.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mtx" aria-label={label}>
        {rows.map((r) => (
          <li key={r.hash + r.transfer}>
            <Link prefetch={false} href={txHref(r)}>
              {r.protocol ? <ProtocolMark id={r.protocol} size={36} /> : <span />}
              <span>
                <span className={r.amount?.symbol ? "m" : undefined}>{amountOf(r)}</span>
                <small>{r.from.name}<ArrowRight size={12} aria-label="to" />{r.to.name}</small>
                {r.role && <small>{ROLE[r.role]}</small>}
              </span>
              <span className="r"><StatusBadge status={r.status} />{r.at !== undefined && <small>{ago(r.at, now)}</small>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
