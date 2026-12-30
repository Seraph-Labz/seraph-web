"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { filterQuery, isFiltered, readFilter } from "@/lib/explorer/filter";
import { CHAIN_IDS, CHAINS, PROTOCOL_IDS, PROTOCOLS, STATUS_IDS, STATUS_LABEL } from "@/lib/explorer/meta";
import type { WalletFilter } from "@/lib/explorer/types";

import { ChainMark, ProtocolMark, STATUS_ICON } from "./kit";

const GROUPS = [
  { key: "protocol", label: "Protocol", ids: PROTOCOL_IDS as string[], name: (id: string) => PROTOCOLS[id as keyof typeof PROTOCOLS].name },
  { key: "chain", label: "Chain", ids: CHAIN_IDS as string[], name: (id: string) => CHAINS[id as keyof typeof CHAINS].name },
] as const;

export function WalletFilters({ base, filter }: { base: string; filter: WalletFilter }) {
  const router = useRouter();
  const sheet = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const href = (f: WalletFilter) => base + filterQuery(f);
  const go = (f: WalletFilter) => router.push(href(f), { scroll: false });

  return (
    <>
      <div className="filters">
        <div className="seg" role="group" aria-label="Status">
          <Link scroll={false} href={href({ ...filter, status: [] })} aria-current={!filter.status.length || undefined}>All</Link>
          {STATUS_IDS.map((s) => {
            const Icon = STATUS_ICON[s];
            return (
              <Link key={s} scroll={false} href={href({ ...filter, status: [s] })} aria-current={filter.status.includes(s) || undefined}>
                <Icon size={14} aria-hidden="true" />{STATUS_LABEL[s]}
              </Link>
            );
          })}
        </div>
        {GROUPS.map((g) => {
          const chosen = filter[g.key] as string[];
          return (
            <label className="sel" key={g.key}>
              <span>{g.label}</span>
              <select value={chosen.length > 1 ? "several" : (chosen[0] ?? "")} onChange={(e) => go({ ...filter, [g.key]: e.target.value ? [e.target.value] : [] })}>
                <option value="">All</option>
                {chosen.length > 1 && <option value="several" disabled>{chosen.length} selected</option>}
                {g.ids.map((id) => <option key={id} value={id}>{g.name(id)}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
          );
        })}
      </div>

      <button type="button" className="btn only-m" style={{ height: 44 }} onClick={() => sheet.current?.showModal()}>
        <span className="row" style={{ gap: 9 }}><SlidersHorizontal size={16} aria-hidden="true" />{isFiltered(filter) ? "Filtered" : "Filter"}</span>
      </button>
      <dialog ref={sheet} className="sheet" aria-labelledby="sheet-title" onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}>
        <form
          ref={form}
          key={href(filter)}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const all = (k: string) => data.getAll(k).join(",");
            sheet.current?.close();
            go(readFilter({ status: all("status"), protocol: all("protocol"), chain: all("chain") }));
          }}
        >
          <div className="row sb">
            <h2 id="sheet-title">Filter crossings</h2>
            <button type="button" className="dim" style={{ minHeight: 44 }} onClick={() => form.current?.querySelectorAll("input").forEach((i) => { i.checked = false; })}>Reset</button>
          </div>
          <fieldset>
            <legend>Status</legend>
            <div className="chips">
              {STATUS_IDS.map((s) => {
                const Icon = STATUS_ICON[s];
                return <label key={s}><input className="vh" type="checkbox" name="status" value={s} defaultChecked={filter.status.includes(s)} /><Icon size={15} aria-hidden="true" />{STATUS_LABEL[s]}</label>;
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend>Protocol</legend>
            <div className="chips">
              {PROTOCOL_IDS.map((p) => <label key={p}><input className="vh" type="checkbox" name="protocol" value={p} defaultChecked={filter.protocol.includes(p)} /><ProtocolMark id={p} size={18} />{PROTOCOLS[p].name}</label>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Chain</legend>
            <div className="chips">
              {CHAIN_IDS.map((c) => <label key={c}><input className="vh" type="checkbox" name="chain" value={c} defaultChecked={filter.chain.includes(c)} /><ChainMark id={c} size={18} />{CHAINS[c].name}</label>)}
            </div>
          </fieldset>
          <button className="btn pri" style={{ width: "100%", marginTop: 26, height: 52 }}>Show crossings</button>
        </form>
      </dialog>
    </>
  );
}
