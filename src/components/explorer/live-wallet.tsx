import Link from "next/link";

import { short } from "@/lib/explorer/format";
import type { WalletPage } from "@/lib/explorer/types";

import { CopyButton, CopyIcon } from "./copy";
import { LiveList } from "./live-list";
import { Remember } from "./recent";
import { Sigil, UNLIT } from "./sigil";

/** A real wallet: its transfers, and no totals, because the API does not count them. */
export function LiveWallet({ page, older, now }: { page: WalletPage; older: boolean; now: number }) {
  const { address, rows, next } = page;
  const base = `/wallet/${address}`;
  const label = `Crossings for ${short(address)}`;
  return (
    <main className="wrap">
      <Remember id={address.startsWith("0x") ? address.toLowerCase() : address} />
      <div className="wh">
        <span className="avatar" />
        <div className="g">
          <h1>{short(address)}</h1>
          <p className="m">
            <span className="only-d">{address}</span>
            <span className="only-m">{short(address)}</span>
            <CopyIcon value={address} what="wallet address" />
          </p>
        </div>
        <div className="acts"><CopyButton label="Copy link" /></div>
      </div>

      {!rows.length ? (
        <div className="mid" style={{ paddingTop: 40 }}>
          <div className="sig" style={{ width: 160 }}><Sigil wings={UNLIT} /></div>
          <h2 style={{ margin: "26px 0 12px" }}>{older ? "No older crossings" : "No crossings recorded"}</h2>
          <p className="lead">Seraph has not seen this wallet send or receive a crossing since it began keeping records.</p>
        </div>
      ) : (
        <section>
          <h2 style={{ marginBottom: 30 }}>{older ? "Older crossings" : "Latest crossings"}</h2>
          <LiveList rows={rows} now={now} dated label={label} />
        </section>
      )}
      {(older || next) && (
        <nav className="row sb" aria-label="Pages" style={{ marginTop: 26, gap: 16 }}>
          {older ? <Link className="btn" href={base}>Back to newest</Link> : <span className="mute">Newest {rows.length} shown</span>}
          {next && <Link className="btn" prefetch={false} href={`${base}?before=${encodeURIComponent(next)}`}>Show older</Link>}
        </nav>
      )}
    </main>
  );
}
