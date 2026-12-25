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
