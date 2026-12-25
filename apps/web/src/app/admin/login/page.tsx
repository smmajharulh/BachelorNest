import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { SuperAdminLoginForm } from "@/components/superadmin/SuperAdminLoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") redirect("/admin");

  return (
    <div className="mx-auto max-w-sm space-y-6 px-4 py-16">
      <div className="space-y-2 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-600 text-white">
          <Shield className="size-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Admin</h1>
        <p className="text-sm text-muted">Sign in with your phone number and password.</p>
      </div>
      {user && (
        <p className="rounded-lg bg-surface px-3 py-2 text-center text-sm text-muted">
          You&apos;re signed in as {user.name}. Signing in here switches to the admin account.
        </p>
      )}
      <SuperAdminLoginForm endpoint="/auth/admin/login" redirectTo="/admin" />
    </div>
  );
}
