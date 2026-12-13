/**
 * Exact BDT conversions at the gateway boundary (PAYMENT.md): integer poisha inside,
 * fixed two-decimal BDT strings outside. No floating point anywhere.
 */
const ZERO = BigInt(0);
const HUNDRED = BigInt(100);

export function minorToBdt(minor: bigint): string {
  if (minor < ZERO) throw new RangeError("negative amount");
  const taka = minor / HUNDRED;
  const poisha = minor % HUNDRED;
  return `${taka}.${poisha.toString().padStart(2, "0")}`;
}

/** Parses "2550", "2550.5" or "2550.00" exactly; anything else (signs, exponents, 3+ decimals) is null. */
export function bdtToMinor(value: string): bigint | null {
  const m = /^(0|[1-9][0-9]{0,15})(?:\.([0-9]{1,2}))?$/.exec(value.trim());
  if (!m) return null;
  return BigInt(m[1]) * HUNDRED + BigInt((m[2] ?? "").padEnd(2, "0"));
}
