import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { AreaGroups } from "@/components/home/AreaGroups";

export const metadata: Metadata = {
  title: "All areas",
  description: "Every Bashundhara R/A block and nearby area on BachelorNest. Pick one to see its rooms, seats and flats for bachelors.",
  alternates: { canonical: "/areas" },
};

const L = {
  en: { title: "All areas", intro: "Pick a block or area to see its ads." },
  bn: { title: "সব এলাকা", intro: "বিজ্ঞাপন দেখতে একটি ব্লক বা এলাকা বেছে নিন।" },
};

export default async function AreasPage() {
  const { locale } = await getI18n();
  const t = L[locale];

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:pt-14">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="mt-2 text-muted">{t.intro}</p>
      </div>
      <AreaGroups />
    </>
  );
}
