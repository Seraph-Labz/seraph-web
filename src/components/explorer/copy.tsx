"use client";

import { Check, Copy, Link2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function useCopy() {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("error");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1800);
  };
  return { state, copy };
}

export function CopyIcon({ value, what }: { value: string; what: string }) {
  const { state, copy } = useCopy();
  return (
    <button type="button" className={`cp${state === "ok" ? " ok" : ""}`} aria-label={`Copy ${what}`} onClick={() => copy(value)}>
      {state === "ok" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span className="vh" role="status">{state === "ok" ? "Copied" : state === "error" ? "Copy failed" : ""}</span>
    </button>
  );
}

/** Copies `value`, or the page address when no value is given. */
export function CopyButton({ value, label, small }: { value?: string; label: string; small?: boolean }) {
  const { state, copy } = useCopy();
  const Icon = state === "ok" ? Check : value === undefined ? Link2 : Copy;
  return (
    <button type="button" className={`btn${small ? " sm" : ""}`} onClick={() => copy(value ?? window.location.href)}>
      <Icon size={16} aria-hidden="true" />
      <span role="status">{state === "ok" ? "Copied" : state === "error" ? "Copy failed" : label}</span>
    </button>
  );
}

/** Appears only where the device has a share sheet. */
export function ShareButton({ title }: { title: string }) {
  const [can, setCan] = useState(false);
  useEffect(() => setCan(typeof navigator.share === "function"), []);
  if (!can) return null;
  return (
    <button type="button" className="btn sm" onClick={() => navigator.share({ title, url: window.location.href }).catch(() => {})}>
      <Share2 size={16} aria-hidden="true" />
      <span>Share</span>
    </button>
  );
}
