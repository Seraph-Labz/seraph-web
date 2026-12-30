"use client";

import { useParams } from "next/navigation";

import { Sky } from "@/components/explorer/sigil";
import { Reveal, TxNotFound } from "@/components/explorer/states";

export default function NotFound() {
  const { hash = "" } = useParams<{ hash?: string }>();
  return (
    <Reveal id={hash} matched={[]}>
      <Sky seed={11} />
      <TxNotFound />
    </Reveal>
  );
}
