import en from "../../../messages/en.json";
import bn from "../../../messages/bn.json";

export type Locale = "en" | "bn";
export const LOCALE_COOKIE = "wb_locale";
const catalogs: Record<Locale, typeof en> = { en, bn };

export function parseLocale(value: unknown): Locale {
  return value === "bn" ? "bn" : "en";
}

export function getMessages(locale: Locale) {
  return catalogs[parseLocale(locale)];
}

/** Non-sensitive display preference only; never shares an auth cookie. */
export function localeCookie(locale: Locale, secure: boolean): string {
  return `${LOCALE_COOKIE}=${parseLocale(locale)}; Path=/; Max-Age=31536000; SameSite=Lax${secure ? "; Secure" : ""}`;
}
