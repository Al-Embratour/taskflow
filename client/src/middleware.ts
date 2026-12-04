import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

// Convenience redirects only: this checks that the login cookie EXISTS, nothing more.
// It cannot verify the token (the secret lives on the API). The API checks the signed token on
// every request, so even a faked cookie never reaches any data.
export function middleware(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (!hasSession && !isAuthPage) return NextResponse.redirect(new URL("/login", request.url));
  if (hasSession && isAuthPage) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/settings"],
};
