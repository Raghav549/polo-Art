import { NextResponse, type NextRequest } from "next/server";

const PRIVATE = ["/admin", "/account", "/checkout", "/cart", "/order", "/wishlist", "/api", "/status"];

export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-pathname", req.nextUrl.pathname);
  const res = NextResponse.next({ request: { headers } });
  if (PRIVATE.some((p) => req.nextUrl.pathname.startsWith(p))) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|images/|favicon.ico).*)"] };
