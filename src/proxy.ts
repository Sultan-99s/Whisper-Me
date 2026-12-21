import { NextResponse, type NextRequest } from "next/server";
import { adminEnabled } from "@/lib/admin-access";

// 1. "/" goes to the visitor's language: a saved choice first, then the browser language, else Bangla.
// 2. On the live site the admin panel does not exist (see admin-access.ts).
// 3. Admin pages need a session cookie. This is only a quick first check: every admin page,
//    action and API route verifies the session itself as well.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const saved = request.cookies.get("wm_lang")?.value;
    const browser = request.headers.get("accept-language")?.toLowerCase() ?? "";
    const lang = saved === "en" || saved === "bn" ? saved : browser.startsWith("en") ? "en" : "bn";
    return NextResponse.redirect(new URL(`/${lang}`, request.url));
  }

  if (pathname.startsWith("/admin") && !adminEnabled()) return new NextResponse("Not found", { status: 404 });

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.cookies.has("wm_admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
}

export const config = {
  matcher: ["/", "/admin/:path*"],
};
