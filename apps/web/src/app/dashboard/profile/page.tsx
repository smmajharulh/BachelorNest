import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { ProfileForm } from "@/components/dashboard/ProfileForm";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Profile</h1>
        {user.isVerifiedOwner && (
          <p className="mt-1 text-sm text-muted">
            <span className="font-semibold text-foreground">{user.name}</span>
            <VerifiedTick /> Verified by BachelorNest. Others see this blue tick next to your name.
          </p>
        )}
      </div>
      <ProfileForm user={user} />
    </div>
  );
}
