import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Prose } from "@/components/common/Prose";

export const metadata: Metadata = {
  title: "Safety tips for renting in Dhaka",
  description: "How to avoid to-let scams in Dhaka: visit before paying, never send advance money to strangers, check the owner, and report suspicious ads on BachelorNest.",
  alternates: { canonical: "/safety-tips" },
};

const content = {
  en: {
    title: "Safety tips for renting",
    intro: "Most landlords are honest, but rental scams do happen in Dhaka. Follow these simple rules and you'll be safe.",
    sections: [
      {
        h: "Before you pay anything",
        items: [
          "Never pay an advance, deposit or “booking fee” before seeing the place in person.",
          "Never send money by bKash/Nagad to someone you haven't met — scammers often ask for a small “token” to hold the seat.",
          "Be careful if the rent is far below other places in the same area. If it looks too good to be true, it usually is.",
          "Ask for a written receipt (money receipt or stamp paper) for every payment.",
        ],
      },
      {
        h: "When you visit",
        items: [
          "Visit in daylight, and take a friend if you can.",
          "Meet the actual owner or the building's manager, not just a “middleman”.",
          "Check water, gas, electricity and the bathroom. Ask how bills are split.",
          "Talk to current tenants or the building guard (darowan) about the owner and the rules.",
        ],
      },
      {
        h: "Protect your information",
        items: [
          "Don't share your NID, photos or bank details until you have decided to rent and met the owner.",
          "BachelorNest will never call you to ask for your login code. Never share the 6-digit code with anyone.",
        ],
      },
      {
        h: "For landlords",
        items: [
          "Ask for a copy of the tenant's NID and a guardian/office contact before handing over keys — police verification forms are common in Dhaka.",
          "Write the rent, advance, notice period and house rules down and give the tenant a copy.",
        ],
      },
    ],
    report: "Seen a suspicious ad? Open it and tap “Report this ad”. Our team reviews every report, and ads with several reports are hidden automatically.",
    browse: "Browse listings",
  },
  bn: {
    title: "নিরাপদে বাসা ভাড়ার পরামর্শ",
    intro: "বেশিরভাগ বাড়িওয়ালা সৎ, তবে ঢাকায় ভাড়া নিয়ে প্রতারণাও হয়। এই সহজ নিয়মগুলো মেনে চললে আপনি নিরাপদ থাকবেন।",
    sections: [
      {
        h: "টাকা দেওয়ার আগে",
        items: [
          "বাসা নিজে গিয়ে না দেখে কখনো অগ্রিম, জামানত বা “বুকিং ফি” দেবেন না।",
          "অপরিচিত কাউকে বিকাশ/নগদে টাকা পাঠাবেন না — প্রতারকেরা প্রায়ই সিট ধরে রাখার জন্য ছোট “টোকেন মানি” চায়।",
          "একই এলাকার তুলনায় ভাড়া অনেক কম হলে সতর্ক থাকুন।",
          "প্রতিটি লেনদেনের লিখিত রসিদ (মানি রিসিট বা স্ট্যাম্প পেপার) নিন।",
        ],
      },
      {
        h: "বাসা দেখতে গেলে",
        items: [
          "দিনের আলোয় যান, সম্ভব হলে একজন বন্ধুকে সাথে নিন।",
          "শুধু “মধ্যস্থতাকারী” নয়, আসল মালিক বা বাড়ির ম্যানেজারের সাথে দেখা করুন।",
          "পানি, গ্যাস, বিদ্যুৎ ও বাথরুম দেখে নিন। বিল কীভাবে ভাগ হয় জিজ্ঞেস করুন।",
          "বর্তমান ভাড়াটিয়া বা দারোয়ানের কাছে মালিক ও নিয়মকানুন সম্পর্কে জেনে নিন।",
        ],
      },
      {
        h: "নিজের তথ্য সুরক্ষিত রাখুন",
        items: [
          "ভাড়া নেওয়ার সিদ্ধান্ত ও মালিকের সাথে দেখা হওয়ার আগে এনআইডি, ছবি বা ব্যাংকের তথ্য দেবেন না।",
          "BachelorNest কখনো আপনাকে ফোন করে লগইন কোড চাইবে না। ৬ সংখ্যার কোড কাউকে দেবেন না।",
        ],
      },
      {
        h: "বাড়িওয়ালাদের জন্য",
        items: [
          "চাবি দেওয়ার আগে ভাড়াটিয়ার এনআইডির কপি ও অভিভাবক/অফিসের যোগাযোগ নিন — ঢাকায় পুলিশ ভেরিফিকেশন ফর্ম প্রচলিত।",
          "ভাড়া, অগ্রিম, নোটিশ পিরিয়ড ও বাসার নিয়ম লিখে রাখুন এবং ভাড়াটিয়াকে একটি কপি দিন।",
        ],
      },
    ],
    report: "সন্দেহজনক বিজ্ঞাপন দেখেছেন? বিজ্ঞাপনটি খুলে “বিজ্ঞাপনটি রিপোর্ট করুন” চাপুন। আমাদের টিম প্রতিটি রিপোর্ট যাচাই করে, আর একাধিক রিপোর্ট পাওয়া বিজ্ঞাপন স্বয়ংক্রিয়ভাবে লুকিয়ে যায়।",
    browse: "বিজ্ঞাপন দেখুন",
  },
};

export default async function SafetyTipsPage() {
  const { locale } = await getI18n();
  const c = content[locale];
  return (
    <Prose title={c.title}>
      <p className="text-lg text-muted">{c.intro}</p>
      {c.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          <ul className="mt-3">
            {s.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      ))}
      <p className="rounded-xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{c.report}</p>
      <p><Link href="/listings">{c.browse} →</Link></p>
    </Prose>
  );
}
