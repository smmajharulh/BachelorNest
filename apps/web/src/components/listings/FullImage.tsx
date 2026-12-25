import { cn } from "@/lib/utils";
import { imageUrl } from "@/lib/image-url";

/**
 * Shows the WHOLE photo (never cropped). Leftover space — e.g. beside a portrait
 * phone photo in a landscape box — is filled with a blurred copy of the same photo
 * instead of empty bars. The parent sets the size (e.g. aspect-[4/3]) and must be `relative`.
 */
export function FullImage({
  src,
  alt,
  className,
  loading = "lazy",
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  return (
    <span className={cn("absolute inset-0 block overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative blurred backdrop */}
      <img src={imageUrl(src, 64)} alt="" aria-hidden loading={loading} className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
      {/* eslint-disable-next-line @next/next/no-img-element -- resized per width by imageUrl() */}
      <img src={imageUrl(src, 1280)} alt={alt} loading={loading} className="relative size-full object-contain" />
    </span>
  );
}
