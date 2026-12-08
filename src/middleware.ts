import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge guard: dashboards require the session cookie to exist at all (the real
 * role check happens server-side in each layout). Also sets baseline security headers.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const protectedPrefix = ["/admin", "/supplier", "/retailer"].some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (protectedPrefix && !req.cookies.get("gsn_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("x-frame-options", "SAMEORIGIN");
  res.headers.set("x-content-type-options", "nosniff");
  res.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  res.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  if (protectedPrefix || pathname.startsWith("/api/")) res.headers.set("x-robots-tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|downloads|brand).*)"] };
