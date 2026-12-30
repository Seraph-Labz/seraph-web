"use client";

import { Unreachable } from "@/components/explorer/states";

export default function TxError({ reset }: { reset: () => void }) {
  return <Unreachable retry={reset} />;
}
