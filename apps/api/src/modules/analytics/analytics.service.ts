import type { AdminChartsDTO, ChartDays, OwnerAdViewsDTO, OwnerViewsDTO, SuperAdminChartsDTO } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";

/** Days are Bangladesh days (UTC+6, no daylight saving). The database stores UTC. */
const BD_OFFSET_HOURS = 6;
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

/** "2026-12-28" for a moment, in Bangladesh time. */
const bdDay = (ms = Date.now()) => new Date(ms + BD_OFFSET_HOURS * HOUR).toISOString().slice(0, 10);

/** The last `count` days, oldest first, ending today; and the UTC moment the first one starts. */
function dayRange(count: ChartDays) {
  const now = Date.now();
  const days = Array.from({ length: count }, (_, i) => bdDay(now - (count - 1 - i) * DAY));
  const start = new Date(Date.parse(`${days[0]}T00:00:00Z`) - BD_OFFSET_HOURS * HOUR);
  return { days, start };
}

type DayRow = { day: string; n: unknown };

/** One number per day, with 0 for days that have no rows. (Counts come back as BigInt, sums as Decimal.) */
function fill(days: string[], rows: DayRow[]) {
  const byDay = new Map(rows.map((r) => [r.day, Number(r.n)]));
  return days.map((d) => byDay.get(d) ?? 0);
}

const bdDaySql = (column: string) =>
  Prisma.raw(`DATE_FORMAT(DATE_ADD(${column}, INTERVAL ${BD_OFFSET_HOURS} HOUR), '%Y-%m-%d')`);

/** Counts one visit: the all-time total and today's row. */
export async function recordView(listingId: string) {
  await prisma.$transaction([
    // Raw so that a visit doesn't change the ad's updatedAt.
    prisma.$executeRaw`UPDATE Listing SET viewCount = viewCount + 1 WHERE id = ${listingId}`,
    prisma.$executeRaw`
      INSERT INTO ListingDailyView (listingId, day, views) VALUES (${listingId}, ${bdDay()}, 1)
      ON DUPLICATE KEY UPDATE views = views + 1`,
  ]);
}

/** First day that has daily counts (visits before that are only in the all-time total). */
async function countedSince() {
  const rows = await prisma.$queryRaw<{ day: string | null }[]>`
    SELECT DATE_FORMAT(MIN(day), '%Y-%m-%d') AS day FROM ListingDailyView`;
  return rows[0]?.day ?? null;
}

/** Visits per day to a landlord's ads; `adId` narrows the daily numbers to one of them. */
export async function ownerViews(ownerId: string, count: ChartDays, adId?: string): Promise<OwnerViewsDTO> {
  const { days } = dayRange(count);
  const [daily, ads, since] = await Promise.all([
    prisma.$queryRaw<DayRow[]>`
      SELECT DATE_FORMAT(v.day, '%Y-%m-%d') AS day, SUM(v.views) AS n
      FROM ListingDailyView v JOIN Listing l ON l.id = v.listingId
      WHERE l.ownerId = ${ownerId} AND v.day >= ${days[0]}
        ${adId ? Prisma.sql`AND l.id = ${adId}` : Prisma.empty}
      GROUP BY v.day`,
    prisma.$queryRaw<{ id: string; title: string; n: unknown }[]>`
      SELECT l.id, l.title, SUM(v.views) AS n
      FROM ListingDailyView v JOIN Listing l ON l.id = v.listingId
      WHERE l.ownerId = ${ownerId} AND v.day >= ${days[0]}
      GROUP BY l.id, l.title ORDER BY n DESC, l.title`,
    countedSince(),
  ]);
  return {
    days,
    views: fill(days, daily),
    ads: ads.map((a) => ({ id: a.id, title: a.title, views: Number(a.n) })),
    countedSince: since,
  };
}

/** Visits per day for every ad of a landlord, in one query. */
export async function ownerAdViews(ownerId: string, count: ChartDays): Promise<OwnerAdViewsDTO> {
  const { days } = dayRange(count);
  const [rows, since] = await Promise.all([
    prisma.$queryRaw<(DayRow & { id: string })[]>`
      SELECT v.listingId AS id, DATE_FORMAT(v.day, '%Y-%m-%d') AS day, v.views AS n
      FROM ListingDailyView v JOIN Listing l ON l.id = v.listingId
      WHERE l.ownerId = ${ownerId} AND v.day >= ${days[0]}`,
    countedSince(),
  ]);
  const grouped = new Map<string, DayRow[]>();
  for (const r of rows) grouped.set(r.id, [...(grouped.get(r.id) ?? []), r]);
  return {
    days,
    byAd: Object.fromEntries([...grouped].map(([id, adRows]) => [id, fill(days, adRows)])),
    countedSince: since,
  };
}

/** Site activity, for every admin. No money here: that's superAdminCharts. */
export async function adminCharts(count: ChartDays): Promise<AdminChartsDTO> {
  const { days, start } = dayRange(count);
  const signups = (role: "TENANT" | "LANDLORD") => prisma.$queryRaw<DayRow[]>`
    SELECT ${bdDaySql("createdAt")} AS day, COUNT(*) AS n FROM User
    WHERE role = ${role} AND createdAt >= ${start} GROUP BY 1`;

  const [views, tenants, landlords, ads, messages, types, areas, topAds, reports, since] = await Promise.all([
    prisma.$queryRaw<DayRow[]>`
      SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, SUM(views) AS n FROM ListingDailyView
      WHERE day >= ${days[0]} GROUP BY ListingDailyView.day`,
    signups("TENANT"),
    signups("LANDLORD"),
    prisma.$queryRaw<DayRow[]>`
      SELECT ${bdDaySql("createdAt")} AS day, COUNT(*) AS n FROM Listing
      WHERE status <> 'DRAFT' AND createdAt >= ${start} GROUP BY 1`,
    prisma.$queryRaw<DayRow[]>`
      SELECT ${bdDaySql("createdAt")} AS day, COUNT(*) AS n FROM Inquiry
      WHERE createdAt >= ${start} GROUP BY 1`,
    prisma.listing.groupBy({ by: ["type"], where: { status: "ACTIVE" }, _count: { _all: true } }),
    prisma.$queryRaw<{ name: string; n: unknown }[]>`
      SELECT a.name, COUNT(*) AS n FROM Listing l JOIN Area a ON a.id = l.areaId
      WHERE l.status = 'ACTIVE' GROUP BY a.id, a.name ORDER BY n DESC, a.name LIMIT 6`,
    prisma.$queryRaw<{ slug: string; title: string; n: unknown }[]>`
      SELECT l.slug, l.title, SUM(v.views) AS n FROM ListingDailyView v JOIN Listing l ON l.id = v.listingId
      WHERE v.day >= ${days[0]} GROUP BY l.id, l.slug, l.title ORDER BY n DESC, l.title LIMIT 6`,
    prisma.report.groupBy({ by: ["reason"], where: { createdAt: { gte: start } }, _count: { _all: true } }),
    countedSince(),
  ]);

  return {
    days,
    views: fill(days, views),
    newTenants: fill(days, tenants),
    newLandlords: fill(days, landlords),
    newAds: fill(days, ads),
    messages: fill(days, messages),
    liveAdsByType: types.map((t) => ({ type: t.type, count: t._count._all })),
    topAreas: areas.map((a) => ({ name: a.name, count: Number(a.n) })),
    topAds: topAds.map((a) => ({ slug: a.slug, title: a.title, views: Number(a.n) })),
    reportsByReason: reports.map((r) => ({ reason: r.reason, count: r._count._all })),
    countedSince: since,
  };
}

/** Money and growth, for the super admin only. Income counts on the day a payment was approved. */
export async function superAdminCharts(count: ChartDays): Promise<SuperAdminChartsDTO> {
  const { days, start } = dayRange(count);
  const income = (purpose: "AD_POST" | "CONTACT_PASS") => prisma.$queryRaw<DayRow[]>`
    SELECT ${bdDaySql("reviewedAt")} AS day, SUM(amountBdt) AS n FROM Payment
    WHERE status = 'SUCCESS' AND purpose = ${purpose} AND reviewedAt >= ${start} GROUP BY 1`;

  const [adPosts, passes, usersBefore, signups, gateways] = await Promise.all([
    income("AD_POST"),
    income("CONTACT_PASS"),
    prisma.user.count({ where: { createdAt: { lt: start } } }),
    prisma.$queryRaw<DayRow[]>`
      SELECT ${bdDaySql("createdAt")} AS day, COUNT(*) AS n FROM User WHERE createdAt >= ${start} GROUP BY 1`,
    prisma.payment.groupBy({
      by: ["gateway"],
      where: { status: "SUCCESS", reviewedAt: { gte: start } },
      _sum: { amountBdt: true },
    }),
  ]);

  let total = usersBefore;
  return {
    days,
    adPostIncome: fill(days, adPosts),
    contactPassIncome: fill(days, passes),
    totalUsers: fill(days, signups).map((n) => (total += n)),
    incomeByGateway: gateways.map((g) => ({ gateway: g.gateway, amountBdt: g._sum.amountBdt ?? 0 })),
  };
}
