"use client";

import { Unreachable } from "@/components/explorer/states";

export default function WalletError({ reset }: { reset: () => void }) {
  return <Unreachable retry={reset} />;
}
