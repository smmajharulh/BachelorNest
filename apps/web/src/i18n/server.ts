import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, dictionaries, type Locale } from "./dictionaries";

/**
 * Language = the visitor's saved choice (cookie), else their browser language,
 * else English.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (saved === "en" || saved === "bn") return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^bn\b/i.test(accept) ? "bn" : "en";
});

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
