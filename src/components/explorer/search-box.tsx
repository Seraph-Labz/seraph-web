"use client";

import { Activity, AtSign, CornerDownLeft, Hash, Search, TriangleAlert, Wallet, Waypoints } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { short } from "@/lib/explorer/format";
import { EXPLORER_HOME, txHref } from "@/lib/explorer/meta";
import { readQuery } from "@/lib/explorer/query";
import type { LookupResult, TxHit } from "@/lib/explorer/types";

import { ProtocolMark, StatusBadge } from "./kit";
import { readRecent } from "./recent";

type Option = { key: string; href: string; icon: React.ReactNode; title: React.ReactNode; sub: React.ReactNode; end?: React.ReactNode };
type Group = { heading: string; options: Option[] };

const PLACEHOLDER = "Search any tx hash or wallet address...";
/** Below this length an unreadable value is probably still being typed. */
const PATIENCE = 20;

const txOption = (t: TxHit): Option => ({
  key: t.hash + (t.transfer ?? ""),
  href: txHref(t),
  icon: t.protocol ? <ProtocolMark id={t.protocol} size={34} /> : <Hash size={20} />,
  title: <span className="m">{short(t.hash)}</span>,
  sub: t.text,
  end: <StatusBadge status={t.status} />,
});
const walletOption = (r: Extract<LookupResult, { kind: "wallet" }>, end: React.ReactNode, full = false): Option => ({
  key: r.address,
  href: `/wallet/${r.ens ?? r.address}`,
  icon: <span className="avatar" style={{ width: 34, height: 34 }} />,
  title: r.ens ?? <span className="m">{short(r.address)}</span>,
  sub: <span className="m">{full ? r.address : short(r.address)}</span>,
  end,
});
const BROWSE: Group = {
  heading: "Browse",
  options: [
    { key: "latest", href: `${EXPLORER_HOME}#latest`, icon: <Activity size={20} />, title: "Latest crossings", sub: "What Seraph saw most recently" },
    { key: "protocols", href: `${EXPLORER_HOME}#protocols`, icon: <Waypoints size={20} />, title: "Protocols", sub: "All 8 at a glance" },
  ],
};
const READS = [
  { Icon: Hash, title: "Transaction hash", sub: "0x followed by 64 characters, or a Solana signature" },
  { Icon: Wallet, title: "Wallet address", sub: "0x followed by 40 characters, or a Solana address" },
  { Icon: AtSign, title: "ENS name", sub: "For example, wraith.eth" },
];

async function lookup(ids: string[], signal: AbortSignal): Promise<LookupResult[]> {
  const res = await fetch(`/api/explorer/lookup?${new URLSearchParams(ids.map((q) => ["q", q]))}`, { signal });
  if (!res.ok) throw new Error(`lookup ${res.status}`);
  return res.json();
}

export function SearchBox({ variant, current, live = false, onDone }: { variant: "hero" | "bar"; current?: string; live?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<LookupResult[]>([]);
  const [found, setFound] = useState<LookupResult>();

  const query = useMemo(() => readQuery(value), [value]);
  const id = "id" in query ? query.id : undefined;
  // A lookup only counts while it answers what is in the field right now.
  const hit = found && found.id === id ? found : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const ids = readRecent().slice(0, 3);
    if (!ids.length) return;
    const ctl = new AbortController();
    lookup(ids, ctl.signal).then((r) => setRecent(r.filter((x) => x.kind !== "none"))).catch(() => {});
    return () => ctl.abort();
  }, [open]);

  useEffect(() => {
    if (!id) return;
    const ctl = new AbortController();
    const t = setTimeout(() => lookup([id], ctl.signal).then(([r]) => setFound(r)).catch(() => {}), 150);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [id]);

  const groups: Group[] = [];
  if (query.kind === "empty") {
    const options = recent.flatMap((r) =>
      r.kind === "tx" ? [txOption(r.tx)] : r.kind === "wallet" ? [walletOption(r, <span className="mute">Wallet</span>)] : [],
    );
    if (options.length) groups.push({ heading: "Recent searches on this device", options });
    groups.push(BROWSE);
  } else if (hit?.kind === "tx") {
    groups.push({ heading: "Transaction found", options: [txOption(hit.tx)] });
  } else if (hit?.kind === "wallet") {
    const cue = <span className="row dim" style={{ gap: 8, fontSize: 14 }}>Open wallet <CornerDownLeft size={15} aria-hidden="true" /></span>;
    groups.push({ heading: hit.ens && query.kind === "ens" ? "ENS name resolved" : "Wallet address", options: [walletOption(hit, cue, true)] });
    if (hit.latest.length) groups.push({ heading: "Latest crossings from this wallet", options: hit.latest.map(txOption) });
  }
  const options = groups.flatMap((g) => g.options);

  const problem =
    query.kind === "invalid"
      ? submitted || value.trim().length >= PATIENCE
        ? query
        : undefined
      : hit?.kind === "closed"
        ? { title: "Seraph cannot read ENS names yet", body: "Paste the full wallet address instead." }
      : hit?.kind === "none"
        ? query.kind === "ens"
          ? { title: "This name does not resolve", body: `No address is set for ${hit.id}. Check the spelling, or paste the wallet address.` }
          : { title: "This hash has not crossed our sight", body: "New transactions appear within 30 seconds of confirmation. Illuminate to open its page and check again." }
        : undefined;
  const showReads = query.kind === "invalid";

  const go = (href: string) => {
    setOpen(false);
    setActive(-1);
    setValue("");
    setSubmitted(false);
    input.current?.blur();
    onDone?.();
    router.push(href);
  };
  const submit = () => {
    if (active >= 0 && options[active]) return go(options[active].href);
    if (query.kind === "empty") return input.current?.focus();
    if (query.kind === "invalid" || hit?.kind === "closed" || (query.kind === "ens" && hit?.kind === "none")) {
      setSubmitted(true);
      setOpen(true);
      return input.current?.focus();
    }
    go(query.href);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) {
      e.preventDefault();
      setOpen(true);
      const n = options.length;
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % n : i <= 0 ? n - 1 : i - 1));
    }
  };

  const expanded = open && (options.length > 0 || !!problem || showReads);
  let index = -1;
  return (
    <div
      ref={root}
      className={`sb-root ${variant}-s`}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form
        role="search"
        className="sb-box"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Search size={variant === "hero" ? 21 : 16} aria-hidden="true" />
        <input
          ref={input}
          role="combobox"
          aria-label="Search any transaction hash, wallet address or ENS name"
          aria-expanded={expanded}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${uid}-${active}` : undefined}
          aria-describedby={problem ? `${uid}-problem` : undefined}
          aria-invalid={query.kind === "invalid" && !!problem}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={current && !open ? current : PLACEHOLDER}
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
            setSubmitted(false);
          }}
          onKeyDown={onKeyDown}
        />
        {variant === "hero" ? <button className="btn pri">Illuminate</button> : <kbd aria-hidden="true">⌘K</kbd>}
      </form>
      {expanded && (
        // Keep focus in the field while the pointer is inside the panel.
        <div className="drop" onMouseDown={(e) => e.preventDefault()}>
          {problem && (
            <div className="warn" role="alert" id={`${uid}-problem`}>
              <TriangleAlert size={22} aria-hidden="true" />
              <div>
                <b>{problem.title}</b>
                <p className="dim">{problem.body}</p>
              </div>
            </div>
          )}
          {showReads && (
            <div>
              <div className="dh">What Seraph reads</div>
              {READS.filter((r) => !live || r.title !== "ENS name").map(({ Icon, title, sub }) => (
                <div className="dr" key={title}>
                  <span className="ico"><Icon size={20} aria-hidden="true" /></span>
                  <span className="tx"><span>{title}</span><small>{sub}</small></span>
                </div>
              ))}
            </div>
          )}
          <div role="listbox" id={`${uid}-list`} aria-label="Suggestions">
            {groups.map((g) => (
              <div role="group" aria-label={g.heading} key={g.heading}>
                <div className="dh" aria-hidden="true">{g.heading}</div>
                {g.options.map((o) => {
                  const i = ++index;
                  return (
                    <a
                      key={o.key}
                      id={`${uid}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      tabIndex={-1}
                      className={`dr${i === active ? " on" : ""}`}
                      href={o.href}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        go(o.href);
                      }}
                    >
                      <span className="ico" aria-hidden="true">{o.icon}</span>
                      <span className="tx"><span>{o.title}</span><small>{o.sub}</small></span>
                      {o.end}
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="keys" aria-hidden="true">
            <span><kbd>↑</kbd> <kbd>↓</kbd>&ensp;Move</span>
            <span><kbd>↵</kbd>&ensp;Illuminate</span>
            <span><kbd>esc</kbd>&ensp;Close</span>
          </div>
        </div>
      )}
    </div>
  );
}
