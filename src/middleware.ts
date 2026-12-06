import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/entries",
  "/import",
  "/budgets",
  "/settings",
];

/**
 * Checagem barata: só verifica se o cookie de sessão existe. A validação real
 * da assinatura acontece no servidor (requireUser) em cada página protegida.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !request.cookies.has("mb_session")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/entries/:path*",
    "/import/:path*",
    "/budgets/:path*",
    "/settings/:path*",
  ],
};
