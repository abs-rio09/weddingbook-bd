const MAX_MINOR = BigInt("9223372036854775807");
const SORTS = ["recommended", "price_asc", "price_desc", "rating_desc"] as const;
type Field = "city" | "category" | "date" | "minPrice" | "maxPrice" | "sort" | "page";
type Errors = Partial<Record<Field, "invalid" | "duplicate" | "range">>;
export type SearchFilters = {
  city?: string; category?: string; date?: string;
  minPriceMinor?: string; maxPriceMinor?: string;
  sort: typeof SORTS[number]; page: number;
};
export type PreviewSearchItem = {
  id: string; city: string; category: string; priceMinor: string;
  rating: number | null; availableDates: readonly string[];
};

function minor(value: string): bigint {
  if (!/^(0|[1-9][0-9]{0,18})$/.test(value)) throw new TypeError("Invalid integer poisha");
  const amount = BigInt(value);
  if (amount > MAX_MINOR) throw new RangeError("Poisha exceeds bigint range");
  return amount;
}

/** Parse a display budget, not a booking price or trusted server quote. */
export function parseBudget(value: string): string {
  const normalized = value.trim().replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  if (!/^(0|[1-9][0-9]{0,16})(\.[0-9]{1,2})?$/.test(normalized)) throw new TypeError("Invalid BDT budget");
  const [whole, fraction = ""] = normalized.split(".");
  return minor((BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"))).toString()).toString();
}

export function isCalendarDate(value: string): boolean {
  if (!/^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readSearch(query: URLSearchParams, categories: readonly string[], cities: readonly string[] = ["dhaka", "chattogram"]):
  { ok: true; filters: SearchFilters } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const read = (key: Field) => {
    if (query.getAll(key).length > 1) errors[key] = "duplicate";
    return (query.get(key) ?? "").trim();
  };
  const city = read("city");
  if (city && !cities.includes(city)) errors.city = "invalid";
  const category = read("category");
  if (category && !categories.includes(category)) errors.category = "invalid";
  const date = read("date");
  if (date && !isCalendarDate(date)) errors.date = "invalid";
  const budget = (key: "minPrice" | "maxPrice") => {
    const value = read(key);
    if (!value) return undefined;
    try { return parseBudget(value); } catch { errors[key] = "invalid"; return undefined; }
  };
  const minPriceMinor = budget("minPrice");
  const maxPriceMinor = budget("maxPrice");
  if (minPriceMinor && maxPriceMinor && minor(minPriceMinor) > minor(maxPriceMinor)) errors.maxPrice = "range";
  const rawSort = read("sort") || "recommended";
  const sort = SORTS.find((value) => value === rawSort);
  if (!sort) errors.sort = "invalid";
  const rawPage = read("page") || "1";
  if (!/^[1-9][0-9]{0,4}$/.test(rawPage)) errors.page = "invalid";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, filters: { city: city || undefined, category: category || undefined, date: date || undefined,
    minPriceMinor, maxPriceMinor, sort: sort ?? "recommended", page: Number(rawPage) } };
}

/** Local mock projection only. Real availability/quotes must be rechecked server-side. */
export function searchPreviews<T extends PreviewSearchItem>(items: readonly T[], filters: SearchFilters, pageSize = 6) {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50 || !Number.isSafeInteger(filters.page) || filters.page < 1) {
    throw new RangeError("Invalid pagination bounds");
  }
  const minimum = filters.minPriceMinor === undefined ? undefined : minor(filters.minPriceMinor);
  const maximum = filters.maxPriceMinor === undefined ? undefined : minor(filters.maxPriceMinor);
  if (minimum !== undefined && maximum !== undefined && minimum > maximum) throw new RangeError("Invalid budget range");
  const rows = items.map((item) => {
    if (item.rating !== null && (!Number.isFinite(item.rating) || item.rating < 0 || item.rating > 5)) throw new RangeError("Invalid rating");
    return { item, amount: minor(item.priceMinor) };
  }).filter(({ item, amount }) =>
    (!filters.city || item.city === filters.city) && (!filters.category || item.category === filters.category) &&
    (!filters.date || item.availableDates.includes(filters.date)) &&
    (minimum === undefined || amount >= minimum) && (maximum === undefined || amount <= maximum));
  rows.sort((left, right) => {
    if (filters.sort === "recommended") return 0;
    let result = 0;
    if (filters.sort === "rating_desc") result = (right.item.rating ?? -1) - (left.item.rating ?? -1);
    else {
      result = left.amount < right.amount ? -1 : left.amount > right.amount ? 1 : 0;
      if (filters.sort === "price_desc") result = -result;
    }
    return result || (left.item.id < right.item.id ? -1 : left.item.id > right.item.id ? 1 : 0);
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(filters.page, pageCount);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize).map(({ item }) => item), total: rows.length, page, pageCount };
}
