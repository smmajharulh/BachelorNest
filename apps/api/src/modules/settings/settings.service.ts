import type { SiteSettingsDTO, UpdateSiteSettingsInput } from "@bachelornest/shared";
import { LIMITS } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";

/** Used until the super admin saves a value. */
export const DEFAULT_SETTINGS: SiteSettingsDTO = {
  feesEnabled: true,
  adFeeBdt: 500,
  passFeeBdt: 40,
  passDays: 7,
  bkashNumber: "",
  nagadNumber: "",
};

const CACHE_MS = 10_000;
let cache: { at: number; value: SiteSettingsDTO } | null = null;

function parse(rows: { key: string; value: string }[]): SiteSettingsDTO {
  const s = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (!(key in s)) continue;
    const k = key as keyof SiteSettingsDTO;
    const def = DEFAULT_SETTINGS[k];
    if (typeof def === "boolean") (s as Record<string, unknown>)[k] = value === "true";
    else if (typeof def === "number") (s as Record<string, unknown>)[k] = Number(value) || def;
    else (s as Record<string, unknown>)[k] = value;
  }
  return s;
}

export async function getSettings(): Promise<SiteSettingsDTO> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const value = parse(await prisma.siteSetting.findMany());
  cache = { at: Date.now(), value };
  return value;
}

const DAY = 24 * 60 * 60_000;

export async function updateSettings(input: UpdateSiteSettingsInput) {
  const before = await getSettings();
  const entries = Object.entries(input).filter(([, v]) => v !== undefined);

  await prisma.$transaction(async (tx) => {
    for (const [key, v] of entries) {
      await tx.siteSetting.upsert({ where: { key }, update: { value: String(v) }, create: { key, value: String(v) } });
    }
    // Going free: ads that were only waiting for payment move on. Ads that were live before go
    // straight back live; brand-new ads go to the normal review queue.
    if (before.feesEnabled && input.feesEnabled === false) {
      await tx.listing.updateMany({
        where: { status: "AWAITING_PAYMENT", publishedAt: { not: null } },
        data: { status: "ACTIVE", expiresAt: new Date(Date.now() + LIMITS.LISTING_EXPIRY_DAYS * DAY) },
      });
      await tx.listing.updateMany({ where: { status: "AWAITING_PAYMENT" }, data: { status: "PENDING" } });
    }
  });

  cache = null;
  return getSettings();
}
