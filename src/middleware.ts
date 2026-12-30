import { NextResponse, type NextRequest } from "next/server";

import { explorerOpen } from "@/lib/explorer/gate";

export function middleware(req: NextRequest) {
  return explorerOpen() ? NextResponse.next() : NextResponse.rewrite(new URL("/_explorer-hidden", req.url));
}

export const config = { matcher: ["/explore/:path*", "/tx/:path*", "/wallet/:path*", "/api/explorer/:path*"] };
