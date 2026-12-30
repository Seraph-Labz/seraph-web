import { explorerOpen } from "@/lib/explorer/gate";
import { isLiveData } from "@/lib/explorer/live";

import { Footer, Header } from "./frame";
import { SigilGradients } from "./sigil";

import "@/app/seraph.css";

/** The frame every page shares: type, color, header and footer. */
export function Shell({ sample = false, children }: { sample?: boolean; children: React.ReactNode }) {
  const open = explorerOpen();
  const live = isLiveData();
  return (
    <div className="sx">
      <SigilGradients />
      {sample && !live && <div className="strip">Preview. Every crossing shown here is sample data.</div>}
      <Header open={open} live={live} />
      {children}
      <Footer open={open} />
    </div>
  );
}
