"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Heart, KeyRound, LayoutDashboard, List, MessageSquare, Plus, Shield, User } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function DashboardNav({
  isAdmin,
  isSuperAdmin = false,
  canPost,
  unread,
}: {
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  canPost: boolean;
  unread: number;
}) {
  const pathname = usePathname();
  const { t } = useI18n();

  const items = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard, exact: true },
    ...(canPost
      ? [
          { href: "/dashboard/listings", label: "My ads", icon: List, exact: true },
          { href: "/dashboard/listings/new", label: t.nav.postAd, icon: Plus, exact: true },
        ]
      : []),
    { href: "/dashboard/inquiries", label: t.nav.messages, icon: MessageSquare, exact: true, badge: unread },
    { href: "/dashboard/favorites", label: t.nav.saved, icon: Heart, exact: true },
    { href: "/dashboard/profile", label: t.nav.profile, icon: User, exact: true },
    ...(!isAdmin ? [{ href: "/premium", label: t.nav.contactPass, icon: KeyRound, exact: true }] : []),
    ...(isAdmin ? [{ href: "/admin", label: t.nav.admin, icon: Shield, exact: false }] : []),
    ...(isSuperAdmin ? [{ href: "/super-admin", label: "Super admin", icon: Crown, exact: false }] : []),
  ];

  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:rounded-2xl md:border md:border-border md:bg-background md:p-2 md:shadow-card">
      {items.map(({ href, label, icon: Icon, exact, ...rest }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        const badge = "badge" in rest ? rest.badge : 0;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-200 ring-inset dark:bg-brand-900/40 dark:text-brand-100 dark:ring-brand-800"
                : "border border-border bg-background text-muted hover:bg-surface hover:text-foreground md:border-transparent md:bg-transparent",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
            {badge ? <span className="ml-auto rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
