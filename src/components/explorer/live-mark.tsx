"use client";

import { Radio } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const REFRESH_MS = 10_000;

/** Says the page is live, and keeps it so while someone is looking. */
export function LiveMark() {
  const router = useRouter();
  useEffect(() => {
    const poll = setInterval(() => document.visibilityState === "visible" && router.refresh(), REFRESH_MS);
    return () => clearInterval(poll);
  }, [router]);
  return <span className="row dim" style={{ gap: 8, fontSize: 14.5 }}><Radio size={15} aria-hidden="true" />Live</span>;
}
