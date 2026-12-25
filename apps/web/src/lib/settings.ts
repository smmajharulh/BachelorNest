import type { SiteSettingsDTO } from "@bachelornest/shared";
import { api } from "./api";

const FALLBACK: SiteSettingsDTO = { feesEnabled: false, adFeeBdt: 500, passFeeBdt: 40, passDays: 7, bkashNumber: "", nagadNumber: "" };

/** Fee settings, always fresh (the super admin can switch fees off at any moment). */
export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  try {
    return (await api<SiteSettingsDTO>("/settings", { cache: "no-store" })).data;
  } catch {
    return FALLBACK;
  }
}
