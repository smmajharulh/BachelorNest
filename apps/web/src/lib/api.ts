import type { ApiSuccess, ApiResponse } from "@bachelornest/shared";

/** The API address as the browser sees it (use for links and <img src> rendered on the server). */
export const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/**
 * In the browser: the public API URL. On the Next.js server: API_INTERNAL_URL when set
 * (e.g. http://api:4000/api in Docker), so server rendering doesn't go out to the internet and back.
 */
export const API_URL =
  typeof window === "undefined" ? process.env.API_INTERNAL_URL || PUBLIC_API_URL : PUBLIC_API_URL;

export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }

  /** Field errors from a VALIDATION_ERROR response, e.g. { title: ["Too short"] } */
  get fieldErrors(): Record<string, string[]> {
    return (this.details && typeof this.details === "object" ? this.details : {}) as Record<string, string[]>;
  }
}

/** Server-only secret (no NEXT_PUBLIC_ prefix, so it never reaches the browser bundle). */
const internalHeaders: Record<string, string> =
  typeof window === "undefined" && process.env.INTERNAL_API_KEY ? { "x-internal-key": process.env.INTERNAL_API_KEY } : {};

type Init = RequestInit & { json?: unknown; next?: NextFetchRequestConfig };

let refreshing: Promise<boolean> | null = null;

/** One shared refresh call even if many requests get 401 at once. */
function refreshSession() {
  refreshing ??= fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

async function request<T>(path: string, init: Init, retried: boolean): Promise<ApiSuccess<T>> {
  const { json, headers, ...rest } = init;
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    ...rest,
    headers: { ...internalHeaders, ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
  });

  // Access token expired in the browser → refresh once and retry.
  if (res.status === 401 && !retried && typeof window !== "undefined" && !path.startsWith("/auth/")) {
    if (await refreshSession()) return request<T>(path, init, true);
  }

  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !body || !body.success) {
    const message = body && !body.success ? body.error.message : `Request failed (${res.status})`;
    throw new ApiClientError(res.status, message, body && !body.success ? body.error.details : undefined);
  }
  return body;
}

/**
 * Browser + server fetch wrapper. Sends cookies and unwraps { success, data }.
 * In Server Components use `serverApi` from "@/lib/server-api" instead (it forwards cookies).
 */
export function api<T>(path: string, init: Init = {}) {
  return request<T>(path, init, false);
}
