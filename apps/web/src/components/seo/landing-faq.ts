import type { ListingCardDTO, SiteSettingsDTO } from "@bachelornest/shared";
import type { Locale } from "@/i18n/dictionaries";
import { formatBdt, formatDate, formatNumber } from "@/lib/utils";

export interface Faq {
  q: string;
  a: string;
}

/** Rent figures from the ads shown on the page (the newest live ones). */
export function rentStats(listings: ListingCardDTO[]) {
  if (!listings.length) return null;
  const rents = listings.map((l) => l.rent).sort((a, b) => a - b);
  const mid = Math.floor(rents.length / 2);
  const median = rents.length % 2 ? rents[mid]! : Math.round((rents[mid - 1]! + rents[mid]!) / 2);
  return { min: rents[0]!, max: rents[rents.length - 1]!, median, sample: rents.length };
}

/**
 * Short, factual answers about renting in one place. Written so search snippets and AI assistants
 * (ChatGPT, Perplexity, Gemini…) can quote them directly. Figures come from live data, never invented.
 */
export function landingFaqs({
  locale,
  place,
  total,
  stats,
  settings,
}: {
  locale: Locale;
  place: string;
  total: number;
  stats: ReturnType<typeof rentStats>;
  settings: SiteSettingsDTO;
}): Faq[] {
  const bdt = (n: number) => formatBdt(n, locale);
  const num = (n: number) => formatNumber(n, locale);
  const today = formatDate(new Date().toISOString(), locale);

  if (locale === "bn") {
    return [
      {
        q: `${place}-এ ব্যাচেলর বাসা ভাড়া কত?`,
        a: stats
          ? `${today} পর্যন্ত BachelorNest-এ ${place}-এর সর্বশেষ ${num(stats.sample)}টি বিজ্ঞাপনে মাসিক ভাড়া ${bdt(stats.min)} থেকে ${bdt(stats.max)}, মাঝামাঝি ${bdt(stats.median)}। সিট সাধারণত রুম বা ফ্ল্যাটের চেয়ে কম ভাড়ার।`
          : `এই মুহূর্তে ${place}-এ কোনো লাইভ বিজ্ঞাপন নেই। আশেপাশের ব্লকগুলো দেখুন — নতুন বিজ্ঞাপন প্রতিদিন আসে।`,
      },
      {
        q: `${place}-এ কি ব্যাচেলরদের বাসা ভাড়া দেওয়া হয়?`,
        a: `হ্যাঁ। BachelorNest-এর প্রতিটি বিজ্ঞাপন ব্যাচেলরদের জন্য — ছাত্র ও চাকরিজীবী। ${place}-এ এখন ${num(total)}টি লাইভ বিজ্ঞাপন আছে; ছেলে/মেয়ে, বাজেট ও সুবিধা অনুযায়ী ফিল্টার করা যায়।`,
      },
      {
        q: "বাড়িওয়ালার সাথে কীভাবে যোগাযোগ করব?",
        a: settings.feesEnabled
          ? `Google দিয়ে লগইন করে ${bdt(settings.passFeeBdt)}-এর ${num(settings.passDays)} দিনের কন্টাক্ট পাস নিন — তখন সব বাড়িওয়ালার ফোন নম্বর ও ঠিকানা দেখা যাবে। কোনো দালাল ফি নেই।`
          : "Google দিয়ে লগইন করলেই বাড়িওয়ালার ফোন নম্বর ও ঠিকানা দেখা যায়। কোনো দালাল ফি নেই।",
      },
      {
        q: "প্রতারণা এড়াতে কী করব?",
        a: "টাকা দেওয়ার আগে নিজে গিয়ে বাসা দেখুন, অপরিচিত কাউকে অগ্রিম টাকা পাঠাবেন না, আর সন্দেহজনক বিজ্ঞাপন রিপোর্ট করুন। প্রতিটি বিজ্ঞাপন প্রকাশের আগে যাচাই করা হয়।",
      },
    ];
  }

  return [
    {
      q: `How much is bachelor rent in ${place}?`,
      a: stats
        ? `As of ${today}, the latest ${stats.sample} live ads in ${place} on BachelorNest ask ${bdt(stats.min)} to ${bdt(stats.max)} per month, with a median of ${bdt(stats.median)}. Seats are usually cheaper than rooms or flats.`
        : `There are no live ads in ${place} right now. Check the nearby blocks — new ads arrive every day.`,
    },
    {
      q: `Can bachelors rent in ${place}?`,
      a: `Yes. Every ad on BachelorNest is open to bachelors — students and job holders. ${place} has ${total} live ad${total === 1 ? "" : "s"} right now, filterable by male/female, budget and amenities.`,
    },
    {
      q: "How do I contact the landlord?",
      a: settings.feesEnabled
        ? `Sign in with Google and get a ${settings.passDays}-day contact pass for ${bdt(settings.passFeeBdt)} to see every landlord's phone number and address. There is no broker fee.`
        : "Sign in with Google to see the landlord's phone number and address. There is no broker fee.",
    },
    {
      q: "How do I avoid to-let scams?",
      a: "Visit the place before paying, never send advance money to strangers, and report suspicious ads. Every ad is checked by our team before it goes live.",
    },
  ];
}
