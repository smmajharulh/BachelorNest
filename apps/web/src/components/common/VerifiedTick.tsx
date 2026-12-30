import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** The blue tick next to the name of anyone the super admin has verified. */
export function VerifiedTick({ label = "Verified by BachelorNest", className }: { label?: string; className?: string }) {
  return (
    <span role="img" aria-label={label} title={label} className="ml-1 inline-flex shrink-0 align-[-0.15em]">
      <BadgeCheck className={cn("size-[1.15em] fill-[#1d9bf0] text-white", className)} aria-hidden />
    </span>
  );
}
