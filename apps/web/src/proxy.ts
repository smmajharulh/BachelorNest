import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const PROTECTED = ["/dashboard", "/admin", "/premium", "/super-admin"];
const SUPER_ADMIN_LOGIN = "/super-admin/login";
const ADMIN_LOGIN = "/admin/login";

/** Super admin and admin pages send people to their own login pages, everything else to /login. */
function loginUrl(pathname: string, search: string, base: string) {
  if (pathname === "/super-admin" || pathname.startsWith("/super-admin/")) return new URL(SUPER_ADMIN_LOGIN, base);
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return new URL(ADMIN_LOGIN, base);
  return new URL(`/login?next=${encodeURIComponent(pathname + search)}`, base);
}

function cookieNameValue(setCookie: string) {
  const [pair = ""] = setCookie.split(";");
  const i = pair.indexOf("=");
  return [pair.slice(0, i).trim(), pair.slice(i + 1).trim()] as const;
}

/**
 * Runs before every page. When the 15-minute access cookie has expired but the
 * refresh cookie is still there, silently refresh the session so Server
 * Components see a logged-in user. The API refuses once the login reaches its time limit (1 hour by default).
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected =
    pathname !== SUPER_ADMIN_LOGIN && pathname !== ADMIN_LOGIN && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const hasAccess = req.cookies.has("bn_at");
  const hasRefresh = req.cookies.has("bn_rt");

  if (!hasAccess && hasRefresh) {
    const r = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        cookie: req.headers.get("cookie") ?? "",
        ...(process.env.INTERNAL_API_KEY ? { "x-internal-key": process.env.INTERNAL_API_KEY } : {}),
      },
    }).catch(() => null);

    const setCookies = r?.headers.getSetCookie() ?? [];

    if (r?.ok) {
      // Make the new cookies visible to this same request...
      const jar = new Map(req.cookies.getAll().map((c) => [c.name, c.value]));
      for (const sc of setCookies) {
        const [name, value] = cookieNameValue(sc);
        jar.set(name, value);
      }
      const headers = new Headers(req.headers);
      headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));

      // ...and store them in the browser.
      const res = NextResponse.next({ request: { headers } });
      for (const sc of setCookies) res.headers.append("set-cookie", sc);
      return res;
    }

    // Only a definite 401 means the session is gone. A network error or 5xx
    // (API restarting, deploy in progress) must NOT log the user out — keep the
    // refresh cookie so the next request can try again.
    const sessionGone = r?.status === 401;
    const login = loginUrl(pathname, search, req.url);
    if (sessionGone) login.searchParams.set("ended", "1"); // the login page explains why
    const res = isProtected
      ? NextResponse.redirect(login)
      : NextResponse.next();
    if (sessionGone) {
      for (const sc of setCookies) res.headers.append("set-cookie", sc); // API's own clear-cookie headers
      res.cookies.delete("bn_rt");
    }
    return res;
  }

  if (isProtected && !hasAccess) {
    return NextResponse.redirect(loginUrl(pathname, search, req.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip static files and Next internals.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
