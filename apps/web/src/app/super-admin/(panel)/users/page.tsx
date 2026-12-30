import type { Metadata } from "next";
import Link from "next/link";
import { ROLES, type Role } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, formatDate } from "@/lib/utils";
import { Pagination } from "@/components/common/Pagination";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { inputClass } from "@/components/ui/form";
import { EmailControl, UserControls } from "@/components/superadmin/UserControls";

export const metadata: Metadata = { title: "Super admin · Users", robots: { index: false, follow: false } };

type Row = {
  id: string;
  name: string;
  phone: string;
  role: Role;
  isBanned: boolean;
  isVerifiedOwner: boolean;
  email: string | null;
  firebaseUid: string | null;
  contactPassUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  _count: { listings: number; payments: number };
};

const ROLE_LABEL: Record<Role, string> = { TENANT: "Tenants", LANDLORD: "Landlords", ADMIN: "Admins", SUPER_ADMIN: "Super admins" };

type Props = { searchParams: Promise<{ q?: string; role?: string; page?: string }> };

export default async function SuperAdminUsersPage({ searchParams }: Props) {
  const { q = "", role = "", page = "1" } = await searchParams;
  const roleFilter = (ROLES as readonly string[]).includes(role) ? (role as Role) : undefined;
  const params = new URLSearchParams({ page, limit: "25", ...(q ? { q } : {}), ...(roleFilter ? { role: roleFilter } : {}) });
  const users = await serverApi<Row[]>(`/super-admin/users?${params}`);
  const now = Date.now();

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Promote anyone to admin, demote admins, ban or unban any account. To delete one, click the name and use
        Delete beside Save changes. Verify gives someone the blue tick that everyone
        sees next to their name; only you can give or remove it. To let an existing account (for example one
        you created for a landlord) sign in with Google, set its Google email — it links on their first Google sign-in. Changes apply immediately — a demoted or banned admin
        loses admin pages on their next click.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <form className="flex min-w-64 flex-1 gap-2">
          {roleFilter && <input type="hidden" name="role" value={roleFilter} />}
          <input name="q" defaultValue={q} placeholder="Search name or phone" className={inputClass} />
          <button className="rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 text-sm font-semibold text-white">Search</button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {[undefined, ...ROLES].map((r) => (
            <Link
              key={r ?? "all"}
              href={`/super-admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(r ? { role: r } : {}) })}`}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                r === roleFilter ? "border-brand bg-brand text-white" : "border-border hover:bg-surface",
              )}
            >
              {r ? ROLE_LABEL[r] : "Everyone"}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-background shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-xs text-muted uppercase">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">Google email</th>
              <th className="px-4 py-2.5">Ads / payments</th>
              <th className="px-4 py-2.5">Contact pass</th>
              <th className="px-4 py-2.5">Joined</th>
              <th className="px-4 py-2.5">Role &amp; actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.data.map((u) => {
              const pass = u.contactPassUntil && new Date(u.contactPassUntil).getTime() > now ? formatDate(u.contactPassUntil) : "—";
              return (
                <tr key={u.id} className={u.isBanned ? "bg-red-50/50 dark:bg-red-950/20" : undefined}>
                  <td className="px-4 py-2.5 font-medium">
                    {u.role === "SUPER_ADMIN" ? u.name : (
                      <Link href={`/admin/users/${u.id}`} className="hover:text-brand-700 hover:underline" title="Edit profile">{u.name}</Link>
                    )}
                    {u.isVerifiedOwner && <VerifiedTick />}
                    {u.isBanned && <span className="ml-2 rounded bg-red-600 px-1.5 text-xs font-bold text-white">BANNED</span>}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{u.phone}</td>
                  <td className="px-4 py-2.5">
                    {u.role === "SUPER_ADMIN" ? (
                      <span className="text-muted">password login</span>
                    ) : (
                      <EmailControl userId={u.id} name={u.name} email={u.email} linked={!!u.firebaseUid} />
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {u._count.listings} / {u._count.payments}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{pass}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    {u.role === "SUPER_ADMIN" ? (
                      <span className="font-semibold text-amber-600">Super admin</span>
                    ) : (
                      <UserControls userId={u.id} name={u.name} role={u.role} isBanned={u.isBanned} isVerifiedOwner={u.isVerifiedOwner} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {users.meta && <Pagination meta={users.meta} basePath="/super-admin/users" params={{ q, ...(roleFilter ? { role: roleFilter } : {}) }} />}
    </div>
  );
}
