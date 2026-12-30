import type { Metadata } from "next";

import { Shell } from "@/components/explorer/shell";

// Remove `robots` and `sample` together with the sample data in lib/explorer/sample.ts.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ExplorerLayout({ children }: { children: React.ReactNode }) {
  return <Shell sample>{children}</Shell>;
}
