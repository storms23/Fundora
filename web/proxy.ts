import { NextResponse } from "next/server";

/** Old bookmarks can contain private identifiers in both the query and fragment. */
export function proxy() {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: "/#main", "Referrer-Policy": "no-referrer" },
  });
}

export const config = {
  matcher: [
    "/enter/:path*", "/login/:path*", "/password-change/:path*", "/admin/:path*",
    "/programs/:path*", "/awards/:path*", "/sponsors/:path*", "/wallet-check/:path*",
  ],
};
