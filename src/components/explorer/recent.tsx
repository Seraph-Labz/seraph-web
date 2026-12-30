"use client";

import { useEffect } from "react";

const KEY = "seraph:recent";

/** Ids only, newest first. Status is always looked up fresh, never stored. */
export function readRecent(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Records a found transaction or wallet in this browser. */
export function Remember({ id }: { id: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 5)));
    } catch {
      /* Storage is blocked. Recent searches are a convenience, so carry on. */
    }
  }, [id]);
  return null;
}
