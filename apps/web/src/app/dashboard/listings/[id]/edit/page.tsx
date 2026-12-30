import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ListingDetailDTO } from "@bachelornest/shared";
import { ApiClientError } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { getAmenities, getAreas, getLandmarks } from "@/lib/reference-data";
import { ListingForm } from "@/components/dashboard/ListingForm";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Alert } from "@/components/ui/form";

export const metadata: Metadata = { title: "Edit ad" };

type Props = { params: Promise<{ id: string }> };

export default async function EditListingPage({ params }: Props) {
  const { id } = await params;
  const listing = await serverApi<ListingDetailDTO>(`/listings/${encodeURIComponent(id)}/edit`)
    .then((r) => r.data)
    .catch((e) => {
      if (e instanceof ApiClientError && (e.status === 404 || e.status === 403)) notFound();
      throw e;
    });
  const [areas, amenities, landmarks] = await Promise.all([getAreas(), getAmenities(), getLandmarks()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{listing.status === "DRAFT" ? "Finish your ad" : "Edit ad"}</h1>
        <StatusBadge status={listing.status} />
      </div>
      {listing.status === "REJECTED" && (
        <Alert>
          Not approved: {listing.rejectionReason ?? "no reason given"}. Fix the issue and save — it will go back for review.
        </Alert>
      )}
      {listing.archive && (
        <Alert kind="info">
          Our team archived this ad{listing.archive.reason && `: ${listing.archive.reason}`}. You can fix it here, but it stays hidden
          until an admin allows it. Ask to repost it from My ads.
        </Alert>
      )}
      <ListingForm areas={areas} amenities={amenities} landmarks={landmarks} initial={listing} />
    </div>
  );
}
