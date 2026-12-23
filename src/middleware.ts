import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SITE_URL } from "@/lib/seo/site";

export function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  if (
    host.endsWith(".up.railway.app") &&
    (request.method === "GET" || request.method === "HEAD") &&
    request.nextUrl.pathname !== "/health" &&
    request.nextUrl.pathname !== "/api/health"
  ) {
    const target = `${SITE_URL}${request.nextUrl.pathname}${request.nextUrl.search}`;
    const response = NextResponse.redirect(target, 301);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
