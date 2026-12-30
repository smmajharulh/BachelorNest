import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { MeDTO, Role } from "@bachelornest/shared";
import { serverApi } from "./server-api";

/** The logged-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<MeDTO | null> => {
  if (!(await cookies()).has("bn_at")) return null;
  try {
    return (await serverApi<MeDTO>("/auth/me")).data;
  } catch {
    return null;
  }
});

/** How long until the visitor's login ends, or null when signed out. */
export async function getSessionRemainingMs(): Promise<number | null> {
  const endsAt = Number((await cookies()).get("bn_exp")?.value);
  if (!endsAt || !(await getCurrentUser())) return null;
  return Math.max(0, endsAt - Date.now());
}

/** Ids of the visitor's saved places, or null when signed out. */
export async function getSavedIds(): Promise<string[] | null> {
  if (!(await getCurrentUser())) return null;
  return serverApi<string[]>("/favorites/ids").then((r) => r.data).catch(() => []);
}

/** Use at the top of protected pages. */
export async function requireUser(nextPath: string, roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}

/** Admin pages: signed-out visitors and non-staff go to the admin login page. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) redirect("/admin/login");
  return user;
}

/** Super admin pages: anyone else goes to the separate super admin login. */
export async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/super-admin/login");
  return user;
}
