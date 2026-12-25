import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForm } from "@/components/dashboard/ProfileForm";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Profile</h1>
      <ProfileForm user={user} />
    </div>
  );
}
