import { getWallet, getWalletCrossings } from "@/lib/explorer/api";
import { isLiveData } from "@/lib/explorer/live";
import { readFilter } from "@/lib/explorer/filter";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  if (isLiveData()) return new Response("Wallet history is not open yet", { status: 404 });
  const now = Date.now();
  const wallet = await getWallet(params.id, now);
  if (!wallet) return new Response("Wallet not found", { status: 404 });
  const filter = readFilter(Object.fromEntries(new URL(req.url).searchParams));
  const { rows } = await getWalletCrossings(wallet.address, filter, Infinity, now);
  const lines = rows.map((r) =>
    [new Date(r.sentAt).toISOString(), r.hash, r.protocol, r.source, r.dest, r.amount, r.token, r.usd.toFixed(2), r.status].join(","),
  );
  return new Response(["sent_at,tx_hash,protocol,source,destination,amount,token,usd,status", ...lines].join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="seraph-${wallet.address}.csv"`,
    },
  });
}
