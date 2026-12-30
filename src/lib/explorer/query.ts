/** Reads what a person typed or pasted into the search field. */
export type Query =
  | { kind: "empty" }
  | { kind: "tx" | "address" | "ens"; id: string; href: string }
  | { kind: "invalid"; title: string; body: string };

const B58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
const bad = (title: string, body: string): Query => ({ kind: "invalid", title, body });
const chars = (n: number) => `${n} character${n === 1 ? "" : "s"}`;

export function readQuery(raw: string): Query {
  const q = raw.trim();
  if (!q) return { kind: "empty" };

  if (/^[^\s./]+(\.[^\s./]+)*\.eth$/i.test(q)) {
    const id = q.toLowerCase();
    return { kind: "ens", id, href: `/wallet/${encodeURIComponent(id)}` };
  }
  const hex = /^0x/i.test(q) ? q.slice(2) : /^[0-9a-f]{64}$/i.test(q) ? q : null;
  if (hex !== null) {
    const id = `0x${hex.toLowerCase()}`;
    const n = id.length;
    if (!/^[0-9a-f]*$/.test(id.slice(2)))
      return bad("This is not a valid hash", "After 0x, a hash holds only the digits 0 to 9 and the letters a to f. Copy the full value and paste it again.");
    if (n === 66) return { kind: "tx", id, href: `/tx/${id}` };
    if (n === 42) return { kind: "address", id, href: `/wallet/${id}` };
    return bad(
      n > 66 ? "This hash is too long" : "This hash is incomplete",
      `It has ${chars(n)}. An EVM transaction hash has 66, and a wallet address has 42. Copy the full value and paste it again.`,
    );
  }
  if (B58.test(q)) {
    if (q.length >= 86 && q.length <= 88) return { kind: "tx", id: q, href: `/tx/${q}` };
    if (q.length >= 32 && q.length <= 44) return { kind: "address", id: q, href: `/wallet/${q}` };
  }
  return bad("Seraph cannot read this", "Enter a transaction hash, a wallet address or an ENS name.");
}
