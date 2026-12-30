import type { Metadata } from "next";
import Link from "next/link";
import { OCCUPATION_LABELS, isStaff, type Occupation, type Role } from "@bachelornest/shared";
import { PUBLIC_API_URL } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { formatDate } from "@/lib/utils";
import { UserToggles } from "@/components/admin/UserToggles";
import { Pagination } from "@/components/common/Pagination";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { inputClass } from "@/components/ui/form";

export const metadata: Metadata = { title: "Admin · Users" };

type AdminUser = {
  id: string;
  name: string;
  phone: string;
  role: Role;
  isBanned: boolean;
  isVerifiedOwner: boolean;
  createdAt: string;
  occupation: Occupation | null;
  idCardUploadedAt: string | null;
  _count: { listings: number };
};

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function AdminUsersPage({ searchParams }: Props) {
  const { q = "", page = "1" } = await searchParams;
  const params = new URLSearchParams({ page, limit: "25", ...(q ? { q } : {}) });
  const users = await serverApi<AdminUser[]>(`/admin/users?${params}`);

  return (
    <div className="space-y-4">
      <form className="flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or phone" className={inputClass} />
        <button className="rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 text-sm font-semibold text-white">Search</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-border bg-background shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-xs text-muted uppercase">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">Role</th>
              <th className="px-4 py-2.5">Ads</th>
              <th className="px-4 py-2.5">ID card</th>
              <th className="px-4 py-2.5">Joined</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.data.map((u) => (
              <tr key={u.id} className={u.isBanned ? "opacity-60" : undefined}>
                <td className="px-4 py-2.5 font-medium">
                  <Link href={`/admin/users/${u.id}`} className="hover:text-brand-700 hover:underline">{u.name}</Link>
                  {u.isVerifiedOwner && <VerifiedTick />}
                </td>
                <td className="px-4 py-2.5 font-mono">{u.phone}</td>
                <td className="px-4 py-2.5">{u.role}</td>
                <td className="px-4 py-2.5">{u._count.listings}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  {u.idCardUploadedAt ? (
                    <a href={`${PUBLIC_API_URL}/admin/users/${u.id}/id-card`} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">
                      View{u.occupation ? ` (${OCCUPATION_LABELS[u.occupation].en})` : ""}
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-2.5">
                  {!isStaff(u.role) && (
                    <div className="flex items-center gap-1.5">
                      <Link href={`/admin/users/${u.id}`} className="rounded-md border border-border px-2 py-1 text-xs font-semibold whitespace-nowrap hover:bg-surface">
                        Edit profile
                      </Link>
                      <UserToggles userId={u.id} isBanned={u.isBanned} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.meta && <Pagination meta={users.meta} basePath="/admin/users" params={{ q }} />}
    </div>
  );
}
