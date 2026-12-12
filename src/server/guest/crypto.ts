import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/**
 * Guest-flow cryptography (docs/data/IDENTITY.md, SECURITY.md). Pure functions over
 * explicit keys so the rules are unit-testable. Nothing here logs or stores secrets.
 */
export type GuestKeys = {
  otp: Buffer; // WB_GUEST_OTP_HMAC_KEY: code and IP HMACs
  contact: Buffer; // WB_CONTACT_LOOKUP_HMAC_KEY: destination lookup HMAC
  csrf: Buffer; // WB_CSRF_KEY: session-bound CSRF tokens
  data: { current: number; keys: Map<number, Buffer> }; // WB_DATA_KEYSET: AES-256-GCM
};

export class GuestConfigError extends Error {}

function decodeKey(name: string, value: string | undefined): Buffer {
  const key = value ? Buffer.from(value, "base64url") : Buffer.alloc(0);
  if (key.length < 32) throw new GuestConfigError(`${name} must be at least 256 bits (base64url)`);
  return key;
}

/** WB_DATA_KEYSET = "1:<base64url>,2:<base64url>"; the highest version encrypts. */
export function parseKeyset(value: string | undefined): GuestKeys["data"] {
  const keys = new Map<number, Buffer>();
  for (const part of (value ?? "").split(",").filter(Boolean)) {
    const [v, k] = part.split(":");
    const version = Number(v);
    if (!Number.isInteger(version) || version < 1) throw new GuestConfigError("WB_DATA_KEYSET version invalid");
    const key = decodeKey("WB_DATA_KEYSET", k);
    if (key.length !== 32) throw new GuestConfigError("WB_DATA_KEYSET keys must be exactly 256 bits");
    keys.set(version, key);
  }
  if (keys.size === 0) throw new GuestConfigError("WB_DATA_KEYSET is empty");
  return { current: Math.max(...keys.keys()), keys };
}

export function loadGuestKeys(env: Record<string, string | undefined>): GuestKeys {
  const keys = {
    otp: decodeKey("WB_GUEST_OTP_HMAC_KEY", env.WB_GUEST_OTP_HMAC_KEY),
    contact: decodeKey("WB_CONTACT_LOOKUP_HMAC_KEY", env.WB_CONTACT_LOOKUP_HMAC_KEY),
    csrf: decodeKey("WB_CSRF_KEY", env.WB_CSRF_KEY),
    data: parseKeyset(env.WB_DATA_KEYSET),
  };
  // Distinct keys: one leaked purpose must not unlock another.
  const all = [keys.otp, keys.contact, keys.csrf, ...keys.data.keys.values()].map((k) => k.toString("hex"));
  if (new Set(all).size !== all.length) throw new GuestConfigError("guest keys must be distinct");
  return keys;
}

const hmac = (key: Buffer, message: string) => createHmac("sha256", key).update(message).digest("base64url");

/** Conservative normalization: trim, lowercase the domain only; no provider-specific rewrites. */
export function normalizeEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.lastIndexOf("@");
  return `${trimmed.slice(0, at)}@${trimmed.slice(at + 1).toLowerCase()}`;
}

export const destinationHmac = (keys: GuestKeys, normalizedEmail: string) => hmac(keys.contact, `dest|${normalizedEmail}`);
export const ipHmac = (keys: GuestKeys, ip: string) => hmac(keys.otp, `ip|${ip}`);

/**
 * Code proof bound to the challenge row (which fixes purpose, destination and booking)
 * and to the browser pre-session. Never a plain hash of the low-entropy code.
 */
export const codeHmac = (keys: GuestKeys, challengeId: string, preSessionDigest: string, code: string) =>
  hmac(keys.otp, `otp|${challengeId}|${preSessionDigest}|${code}`);

/** Resend/rate scope: purpose + destination (+ booking reference for tracking). */
export const rateScopeDigest = (purpose: string, destination: string, reference = "") =>
  createHash("sha256").update(`${purpose}|${destination}|${reference}`).digest("hex");

/** Eight digits, uniform, from the CSPRNG. */
export const generateCode = () => randomInt(0, 100_000_000).toString().padStart(8, "0");

/** 256-bit opaque token for cookies; only its digest is stored. */
export const newToken = () => randomBytes(32).toString("base64url");
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");

export type CsrfBinding = "pre" | "guest";
export const csrfToken = (keys: GuestKeys, binding: CsrfBinding, sessionDigest: string) =>
  hmac(keys.csrf, `csrf|${binding}|${sessionDigest}`);

export function csrfMatches(keys: GuestKeys, binding: CsrfBinding, sessionDigest: string, presented: string | null) {
  if (!presented) return false;
  const expected = Buffer.from(csrfToken(keys, binding, sessionDigest));
  const actual = Buffer.from(presented);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * AES-256-GCM envelope "v1.<keyVersion>.<iv>.<ciphertext+tag>" (base64url parts).
 * `context` is bound as associated data so a contact ciphertext cannot be replayed as a payload.
 */
export function seal(keys: GuestKeys, context: string, plaintext: string) {
  const version = keys.data.current;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keys.data.keys.get(version)!, iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: `v1.${version}.${iv.toString("base64url")}.${body.toString("base64url")}`, keyVersion: version };
}

export function open(keys: GuestKeys, context: string, envelope: string): string {
  const [format, v, iv, body] = envelope.split(".");
  const key = keys.data.keys.get(Number(v));
  if (format !== "v1" || !key || !iv || !body) throw new GuestConfigError("unreadable envelope");
  const raw = Buffer.from(body, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString("utf8");
}
