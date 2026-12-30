import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isStaff, type MeDTO } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { formatDate } from "@/lib/utils";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { DeleteUserButton } from "@/components/superadmin/DeleteUserButton";
import { Alert } from "@/components/ui/form";

export const metadata: Metadata = { title: "Admin · Edit profile" };

type Props = { params: Promise<{ id: string }> };
type AdminUserProfile = MeDTO & { lastLoginAt: string | null; _count: { listings: number } };

const ROLE_LABEL: Record<MeDTO["role"], string> = {
  TENANT: "Tenant",
  LANDLORD: "Landlord",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super admin",
};

export default async function AdminEditUserPage({ params }: Props) {
  const { id } = await params;
  const [me, user] = await Promise.all([
    getCurrentUser(),
    serverApi<AdminUserProfile>(`/admin/users/${encodeURIComponent(id)}`).then((r) => r.data).catch(() => null),
  ]);
  if (!user) notFound();

  // Same rule as the API: admins edit tenants and landlords; admin accounts only by the super admin.
  const canEdit =
    !isStaff(user.role) || (user.role === "ADMIN" && me?.role === "SUPER_ADMIN") || me?.id === user.id;

  const canDelete = me?.role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN";

  return (
    <div className="max-w-xl space-y-5">
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> All users
      </Link>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">
          {user.name}
          {user.isVerifiedOwner && <VerifiedTick />}
        </h2>
        <p className="text-sm text-muted">
          {ROLE_LABEL[user.role]} · {user._count.listings} ad{user._count.listings === 1 ? "" : "s"} · joined {formatDate(user.createdAt)}
          {user.lastLoginAt ? ` · last login ${formatDate(user.lastLoginAt)}` : ""}
          {user.isBanned ? " · banned" : ""}
        </p>
      </div>
      {canEdit ? (
        <ProfileForm
          user={user}
          adminUserId={user.id}
          actions={
            canDelete && <DeleteUserButton userId={user.id} name={user.name} adCount={user._count.listings} afterHref="/super-admin/users" />
          }
        />
      ) : (
        <Alert kind="info">Only the super admin can change admin accounts.</Alert>
      )}
    </div>
  );
}
