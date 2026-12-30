import type { ListingStatus } from "@bachelornest/shared";
import { cn } from "@/lib/utils";

const styles: Record<ListingStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200",
  RENTED: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  EXPIRED: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  DRAFT: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  AWAITING_PAYMENT: "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200",
  ARCHIVED: "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
};

const labels: Record<ListingStatus, string> = {
  ACTIVE: "Live",
  PENDING: "In review",
  REJECTED: "Needs changes",
  RENTED: "Rented",
  EXPIRED: "Expired",
  DRAFT: "Draft",
  AWAITING_PAYMENT: "Awaiting payment",
  ARCHIVED: "Archived",
};

export function StatusBadge({ status }: { status: ListingStatus }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", styles[status])}>{labels[status]}</span>;
}
