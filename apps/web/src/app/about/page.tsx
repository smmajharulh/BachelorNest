import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { getSiteSettings } from "@/lib/settings";
import { formatBdt, formatNumber } from "@/lib/utils";
import { Prose } from "@/components/common/Prose";

export const metadata: Metadata = {
  title: "About BachelorNest",
  description: "BachelorNest is a rental website for bachelors in Bashundhara R/A, Dhaka and the areas around it: seats, rooms and flats for students and job holders, near NSU, IUB and AIUB.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const [{ locale }, settings] = await Promise.all([getI18n(), getSiteSettings()]);
  const pass = formatBdt(settings.passFeeBdt, locale);
  const ad = formatBdt(settings.adFeeBdt, locale);
  const days = formatNumber(settings.passDays, locale);

  if (locale === "bn") {
    return (
      <Prose title="BachelorNest সম্পর্কে">
        <p className="text-lg text-muted">ঢাকায় ব্যাচেলর হিসেবে বাসা খোঁজা কঠিন। অনেক বাড়িওয়ালা ব্যাচেলর ভাড়া দেন না, আর যারা দেন তাদের বিজ্ঞাপন ছড়িয়ে থাকে দেয়ালের টু-লেট নোটিশ আর ফেসবুক গ্রুপে।</p>
        <p>BachelorNest হলো বসুন্ধরা আবাসিক এলাকা ও এর আশেপাশের ব্যাচেলরদের জন্য ভাড়ার ওয়েবসাইট: ছাত্র ও চাকরিজীবীদের জন্য সিট, রুম ও ফ্ল্যাট — ব্লক, বাজেট এবং NSU, IUB ও AIUB-এর কাছাকাছি অনুযায়ী খোঁজা যায়।</p>
        <h2>এক নজরে</h2>
        <ul>
          <li><strong>এলাকা:</strong> বসুন্ধরা আ/এ, ঢাকা ১২২৯ (সব ব্লক), এবং কুড়িল, কুড়াতলী, ভাটারা ও নিকুঞ্জের মতো আশেপাশের এলাকা।</li>
          <li><strong>বিজ্ঞাপনের ধরন:</strong> মেস সিট, রুম ও ফ্ল্যাট।</li>
          <li><strong>কাদের জন্য:</strong> ছাত্র ও চাকরিজীবী ব্যাচেলর, ছেলে ও মেয়ে।</li>
          <li>
            <strong>খরচ:</strong>{" "}
            {settings.feesEnabled
              ? `বাসা খোঁজা ফ্রি; বাড়িওয়ালার নম্বর ও ঠিকানা দেখতে ${days} দিনের কন্টাক্ট পাস ${pass}। বাড়িওয়ালার প্রতি বিজ্ঞাপন ${ad} (৩০ দিন)। কোনো দালাল ফি নেই।`
              : "এখন সম্পূর্ণ ফ্রি — ভাড়াটিয়া ও বাড়িওয়ালা দুজনের জন্যই। কোনো দালাল ফি নেই।"}
          </li>
          <li><strong>লগইন:</strong> Google অ্যাকাউন্ট দিয়ে।</li>
        </ul>
        <h2>কেন BachelorNest</h2>
        <ul>
          <li>সরাসরি বাড়িওয়ালার সাথে কথা বলুন — কোনো দালাল নেই।</li>
          <li>প্রতিটি বিজ্ঞাপন প্রকাশের আগে আমাদের টিম যাচাই করে।</li>
          <li>সন্দেহজনক বিজ্ঞাপন এক ক্লিকে রিপোর্ট করা যায়।</li>
        </ul>
        <p><Link href="/dashboard/listings/new">বিজ্ঞাপন দিন</Link> · <Link href="/listings">বাসা খুঁজুন</Link> · <Link href="/safety-tips">নিরাপত্তা টিপস</Link></p>
      </Prose>
    );
  }

  return (
    <Prose title="About BachelorNest">
      <p className="text-lg text-muted">Finding a place to live in Dhaka as a bachelor is hard. Many landlords won&apos;t rent to bachelors, and the ones who do are scattered across wall posters and Facebook groups.</p>
      <p>BachelorNest is a rental website for bachelors in Bashundhara Residential Area, Dhaka and the neighbourhoods around it: seats, rooms and flats for students and job holders, searchable by area or block, budget and distance to NSU, IUB and AIUB.</p>
      <h2>At a glance</h2>
      <ul>
        <li><strong>Area covered:</strong> Bashundhara R/A, Dhaka 1229 (all blocks), plus nearby areas such as Kuril, Kuratoli, Vatara and Nikunja.</li>
        <li><strong>Listing types:</strong> mess seats, rooms and flats.</li>
        <li><strong>Who it&apos;s for:</strong> bachelor students and job holders, male and female.</li>
        <li>
          <strong>Cost:</strong>{" "}
          {settings.feesEnabled
            ? `Searching is free; a ${days}-day contact pass to see landlords' phone numbers and addresses costs ${pass}. Landlords pay ${ad} per ad (live for 30 days). No broker fee.`
            : "Currently free for both tenants and landlords. No broker fee."}
        </li>
        <li><strong>Sign-in:</strong> with a Google account.</li>
      </ul>
      <h2>Why BachelorNest</h2>
      <ul>
        <li>Deal directly with landlords — no broker fee.</li>
        <li>Every ad is reviewed by our team before it goes live.</li>
        <li>One-tap reporting for suspicious ads.</li>
      </ul>
      <p><Link href="/dashboard/listings/new">Post an ad</Link> · <Link href="/listings">Find a place</Link> · <Link href="/safety-tips">Safety tips</Link></p>
    </Prose>
  );
}
