import { NextResponse, type NextRequest } from "next/server";

/** Old bookmarks can contain private identifiers in both the query and fragment. */
export function proxy(request: NextRequest) {
  return NextResponse.redirect(new URL("/#main", request.url), {
    status: 303,
    headers: { "Referrer-Policy": "no-referrer" },
  });
}

export const config = {
  matcher: [
    "/enter/:path*", "/login/:path*", "/password-change/:path*", "/admin/:path*",
    "/programs/:path*", "/awards/:path*", "/sponsors/:path*", "/wallet-check/:path*",
  ],
};
