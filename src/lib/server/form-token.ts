import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Signed "form opened at" token. The server issues it when the form loads
 * and checks it on submit, so the 3-second minimum is measured by the
 * server and cannot be faked by a bot.
 *
 * Format: base64url(issuedAtMs) "." base64url(nonce) "." base64url(hmac)
 */

export interface FormTokenPolicy {
  readonly minAgeMs: number;
  readonly maxAgeMs: number;
  /** Allowed clock difference between server instances. */
  readonly clockSkewMs: number;
}

export const DEFAULT_FORM_TOKEN_POLICY: FormTokenPolicy = {
  minAgeMs: 3_000,
  maxAgeMs: 24 * 60 * 60 * 1_000,
  clockSkewMs: 5_000,
};

export type FormTokenCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "invalid" | "too_fast" | "expired" };

const MAX_TOKEN_LENGTH = 200;

function sign(secret: string, payload: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createFormToken(secret: string, nowMs: number): string {
  const issuedAt = Buffer.from(String(Math.floor(nowMs))).toString("base64url");
  const nonce = randomBytes(12).toString("base64url");
  const payload = `${issuedAt}.${nonce}`;
  return `${payload}.${sign(secret, payload).toString("base64url")}`;
}

export function verifyFormToken(
  token: string,
  secret: string,
  nowMs: number,
  policy: FormTokenPolicy = DEFAULT_FORM_TOKEN_POLICY,
): FormTokenCheck {
  if (token.length === 0 || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: "invalid" };
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "invalid" };
  const [issuedAtPart, noncePart, signaturePart] = parts as [string, string, string];

  const expected = sign(secret, `${issuedAtPart}.${noncePart}`);
  const actual = Buffer.from(signaturePart, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return { ok: false, reason: "invalid" };
  }

  const issuedAtText = Buffer.from(issuedAtPart, "base64url").toString("utf8");
  if (!/^\d{1,16}$/.test(issuedAtText)) return { ok: false, reason: "invalid" };
  const ageMs = nowMs - Number(issuedAtText);

  if (ageMs < -policy.clockSkewMs) return { ok: false, reason: "invalid" };
  if (ageMs < policy.minAgeMs) return { ok: false, reason: "too_fast" };
  if (ageMs > policy.maxAgeMs) return { ok: false, reason: "expired" };
  return { ok: true };
}
