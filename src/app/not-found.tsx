import Link from "next/link";

import { Shell } from "@/components/explorer/shell";
import { Sigil, Sky } from "@/components/explorer/sigil";

export default function NotFound() {
  return (
    <Shell>
      <Sky seed={23} />
      <main className="wrap mid lost">
        <div className="wm"><Sigil glow={false} /></div>
        <h1>Lost in the void</h1>
        <p className="lead">This page does not exist. The link may be mistyped, or the page may have moved.</p>
        <div className="acts"><Link className="btn pri" href="/">Return home</Link></div>
      </main>
    </Shell>
  );
}
