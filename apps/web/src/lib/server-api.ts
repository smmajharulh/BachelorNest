import { cookies } from "next/headers";
import { api } from "./api";

/** For Server Components / Server Actions: forwards the visitor's auth cookies to the API. */
export async function serverApi<T>(path: string, init: RequestInit = {}) {
  const cookieHeader = (await cookies()).toString();
  return api<T>(path, {
    cache: "no-store",
    ...init,
    headers: { ...(cookieHeader ? { Cookie: cookieHeader } : {}), ...init.headers },
  });
}

/**
 * For public lists that show more to signed-in visitors (e.g. which gender an ad is for).
 * Signed-in visitors get a fresh, personal response; everyone else shares the cached public one set by `init`.
 */
export async function viewerApi<T>(path: string, init?: Parameters<typeof api>[1]) {
  return (await cookies()).has("bn_at") ? serverApi<T>(path) : api<T>(path, init);
}
