import Link from "next/link";
import { canPostAds, isStaff } from "@bachelornest/shared";
import { Crown, Heart, Home, KeyRound, LayoutDashboard, MessageSquare, Plus, Shield, User } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { getI18n } from "@/i18n/server";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { LanguageToggle } from "./LanguageToggle";
import { RoleToggle } from "./RoleToggle";
import { imageUrl } from "@/lib/image-url";

const menuItem =
  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground/85 transition-colors hover:bg-surface hover:text-foreground";

export async function Navbar() {
  const [user, { t }] = await Promise.all([getCurrentUser(), getI18n()]);
  const unread = user
    ? await serverApi<{ count: number }>("/inquiries/unread-count").then((r) => r.data.count).catch(() => 0)
    : 0;

  const links = [
    { href: "/listings?type=SEAT", label: t.nav.seats },
    { href: "/listings?type=ROOM", label: t.nav.rooms },
    { href: "/listings?type=FLAT", label: t.nav.flats },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 shadow-[0_1px_0_rgb(15_23_42/0.02),0_4px_16px_-8px_rgb(15_23_42/0.08)] backdrop-blur-xl backdrop-saturate-150">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-brand-800 dark:text-brand-100">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand transition-transform group-hover:-rotate-6">
            <Home className="size-4" aria-hidden />
          </span>
          <span className="hidden font-sans min-[420px]:inline">BachelorNest</span>
        </Link>

        <ul className="hidden items-center gap-1 text-sm font-medium text-muted md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded-lg px-3 py-2 transition-colors hover:bg-surface hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageToggle compact={!!user} />
          {user && (user.role === "LANDLORD" || user.role === "TENANT") && <RoleToggle role={user.role} />}
          {user ? (
            <details className="group relative">
              <summary className="relative flex cursor-pointer list-none items-center gap-2 rounded-xl border border-transparent px-1.5 py-1 transition-colors hover:border-border hover:bg-surface group-open:border-border group-open:bg-surface [&::-webkit-details-marker]:hidden">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small avatar, resized by imageUrl()
                  <img src={imageUrl(user.avatarUrl, 64)} alt="" className="size-8 rounded-full object-cover ring-2 ring-background" referrerPolicy="no-referrer" />
                ) : (
                  <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-sm font-bold text-brand-800 ring-2 ring-background">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
                {unread > 0 && (
                  <span className="absolute top-0 left-7 grid min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-background">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
                <span className="sr-only">{user.name}</span>
              </summary>
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-background p-1.5 shadow-card-hover">
                <Link href="/dashboard" className={menuItem}>
                  <LayoutDashboard className="size-4" aria-hidden /> {t.nav.dashboard}
                </Link>
                <Link href="/dashboard/inquiries" className={menuItem}>
                  <MessageSquare className="size-4" aria-hidden /> {t.nav.messages}
                  {unread > 0 && (
                    <span className="ml-auto rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{unread}</span>
                  )}
                </Link>
                <Link href="/dashboard/favorites" className={menuItem}>
                  <Heart className="size-4" aria-hidden /> {t.nav.saved}
                </Link>
                <Link href="/dashboard/profile" className={menuItem}>
                  <User className="size-4" aria-hidden /> {t.nav.profile}
                </Link>
                {!isStaff(user.role) && (
                  <Link href="/premium" className={menuItem}>
                    <KeyRound className="size-4" aria-hidden /> {t.nav.contactPass}
                  </Link>
                )}
                {isStaff(user.role) && (
                  <Link href="/admin" className={menuItem}>
                    <Shield className="size-4" aria-hidden /> {t.nav.admin}
                  </Link>
                )}
                {user.role === "SUPER_ADMIN" && (
                  <Link href="/super-admin" className={menuItem}>
                    <Crown className="size-4" aria-hidden /> Super admin
                  </Link>
                )}
                <hr className="my-1 border-border" />
                <LogoutButton className={`${menuItem} text-red-600`} label={t.nav.logout} />
              </div>
            </details>
          ) : (
            <Link href="/login" className="rounded-xl px-2 py-2 text-sm font-semibold transition-colors hover:bg-surface sm:px-3.5">
              {t.nav.login}
            </Link>
          )}
          {/* Visitors may be landlords, so they see it too; logged-in tenants don't. */}
          {(!user || canPostAds(user.role)) && (
            <Link
              href="/dashboard/listings/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-sm font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700"
            >
              <Plus className="size-4" aria-hidden />
              <span className="hidden sm:inline">{t.nav.postAd}</span>
              <span className="sm:hidden">{t.nav.post}</span>
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
