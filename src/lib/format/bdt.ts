export type MoneyLocale = "en" | "bn";

const MAX_POISHA = BigInt("9223372036854775807");
const HUNDRED = BigInt(100);
const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";
const formatters = {
  en: new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }),
  bn: new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 }),
} as const;

/** Display integer poisha exactly. Never use this display string for accounting. */
export function formatBDT(poisha: string, locale: MoneyLocale = "en"): string {
  if (locale !== "en" && locale !== "bn") {
    throw new RangeError("Unsupported money locale");
  }
  if (typeof poisha !== "string" || poisha.trim() !== poisha || !/^(0|[1-9][0-9]{0,18})$/.test(poisha)) {
    throw new TypeError("Expected a canonical nonnegative integer poisha string");
  }
  const amount = BigInt(poisha);
  if (amount > MAX_POISHA) {
    throw new RangeError("Amount exceeds the supported bigint range");
  }
  const whole = formatters[locale].format(amount / HUNDRED);
  const fraction = (amount % HUNDRED).toString().padStart(2, "0");
  const localizedFraction = locale === "bn"
    ? fraction.replace(/[0-9]/g, (digit) => BANGLA_DIGITS[digit.charCodeAt(0) - 48])
    : fraction;
  const currency = locale === "bn" ? "৳" : "BDT";
  return `${currency}\u00a0${whole}.${localizedFraction}`;
}
