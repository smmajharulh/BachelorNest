import Link from "next/link";
import { Search, UserCog } from "lucide-react";
import { getI18n } from "@/i18n/server";

const text = {
  en: {
    title: "Only landlords can post ads",
    body: "Your account is set up for finding a place, so you can search, save places and message owners — but not post ads.",
    switchHint: "Have a seat, room or flat to let (for example a sublet)? Change your account to Landlord in your profile.",
    profile: "Go to profile",
    browse: "Find a place",
  },
  bn: {
    title: "শুধু বাড়িওয়ালারা বিজ্ঞাপন দিতে পারেন",
    body: "আপনার অ্যাকাউন্টটি বাসা খোঁজার জন্য — আপনি খুঁজতে, সংরক্ষণ করতে ও মালিককে বার্তা পাঠাতে পারবেন, কিন্তু বিজ্ঞাপন দিতে পারবেন না।",
    switchHint: "ভাড়া দেওয়ার মতো সিট, রুম বা ফ্ল্যাট (যেমন সাবলেট) আছে? প্রোফাইলে গিয়ে অ্যাকাউন্টের ধরন বাড়িওয়ালা করে নিন।",
    profile: "প্রোফাইলে যান",
    browse: "বাসা খুঁজুন",
  },
};

/** Shown to tenant accounts that reach an ad-posting page. */
export async function LandlordOnlyNotice() {
  const { locale } = await getI18n();
  const s = text[locale];
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-16 text-center">
      <p className="text-lg font-semibold">{s.title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{s.body}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{s.switchHint}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/listings" className="inline-flex items-center gap-1.5 rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
          <Search className="size-4" aria-hidden /> {s.browse}
        </Link>
        <Link href="/dashboard/profile" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold shadow-card transition-colors hover:bg-surface">
          <UserCog className="size-4" aria-hidden /> {s.profile}
        </Link>
      </div>
    </div>
  );
}
