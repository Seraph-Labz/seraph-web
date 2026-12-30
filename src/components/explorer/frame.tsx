"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { short } from "@/lib/explorer/format";
import { EXPLORER_HOME, GITHUB_URL, X_URL } from "@/lib/explorer/meta";

import { SearchBox } from "./search-box";
import { Sigil } from "./sigil";

// Protocols, Chains and API gain their own pages next. Link only to what exists.
const links = (open: boolean) =>
  open
    ? [
        { href: EXPLORER_HOME, label: "Explorer" },
        { href: `${EXPLORER_HOME}#protocols`, label: "Protocols" },
      ]
    : [
        { href: "/#stages", label: "How it works" },
        { href: "/#coverage", label: "Coverage" },
      ];

export function Header({ open: explorer, live }: { open: boolean; live: boolean }) {
  const path = usePathname();
  // The explorer home has its own, larger field. Without the explorer there is nothing to search.
  const search = explorer && path !== "/" && path !== EXPLORER_HOME;
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const current = path.match(/^\/(?:tx|wallet)\/([^/]+)/)?.[1];

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (open) bar.current?.querySelector("input")?.focus();
  }, [open]);

  return (
    <header ref={bar} className={`hd${open ? " open" : ""}`}>
      <div className="wrap">
        <Link className="brand" href="/">
          <span style={{ width: 30 }}><Sigil glow={false} /></span>
          Seraph
        </Link>
        {search && <SearchBox variant="bar" live={live} current={current && short(decodeURIComponent(current))} onDone={() => setOpen(false)} />}
        <nav aria-label="Main">
          {links(explorer).map((n) => <Link key={n.label} href={n.href}>{n.label}</Link>)}
        </nav>
        {search && (
          <button type="button" className="tog" aria-expanded={open} aria-label={open ? "Close search" : "Open search"} onClick={() => setOpen(!open)}>
            {open ? "Cancel" : <Search size={22} aria-hidden="true" />}
          </button>
        )}
      </div>
    </header>
  );
}

export function Footer({ open }: { open: boolean }) {
  return (
    <footer className="ft">
      <div className="wrap">
        <span>© 2026 Seraph Labs</span>
        <nav aria-label="Footer">
          {links(open).map((n) => <Link key={n.label} href={n.href}>{n.label}</Link>)}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={X_URL} target="_blank" rel="noopener noreferrer">X</a>
          <a href="mailto:hello@seraphh.xyz">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
