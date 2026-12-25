import type { Metadata } from "next";
import { getAmenities, getAreas, getLandmarks } from "@/lib/reference-data";
import { canPostAds, isStaff } from "@bachelornest/shared";
import { getSiteSettings } from "@/lib/settings";
import { formatBdt } from "@/lib/utils";
import { requireUser } from "@/lib/auth";
import { LandlordOnlyNotice } from "@/components/dashboard/LandlordOnlyNotice";
import { ListingForm } from "@/components/dashboard/ListingForm";

export const metadata: Metadata = { title: "Post an ad" };

export default async function NewListingPage() {
  const [user, areas, amenities, landmarks, settings] = await Promise.all([
    requireUser("/dashboard/listings/new"),
    getAreas(),
    getAmenities(),
    getLandmarks(),
    getSiteSettings(),
  ]);
  if (!canPostAds(user.role)) return <LandlordOnlyNotice />;
  const isAdmin = isStaff(user.role);
  const intro = isAdmin
    ? "Staff ads are free and go live immediately."
    : settings.feesEnabled
      ? `Each ad costs ${formatBdt(settings.adFeeBdt)} (bKash/Nagad) and stays live for 30 days. You'll pay after filling in the form; ads are reviewed before going live.`
      : "Free for everyone. Ads are reviewed before going live.";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Post a to-let ad</h1>
        <p className="text-muted">
          {intro}
        </p>
      </div>
      <ListingForm areas={areas} amenities={amenities} landmarks={landmarks} isAdmin={isAdmin} />
    </div>
  );
}
