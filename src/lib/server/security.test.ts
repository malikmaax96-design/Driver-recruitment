import { describe, expect, it } from "vitest";
import { clientKeyFromHeaders, ipv6Prefix64 } from "./client-key";
import { ConfigError, getServerEnv } from "./env";
import { createFormToken, verifyFormToken } from "./form-token";
import { SlidingWindowRateLimiter } from "./rate-limit";

const SECRET = "x".repeat(40);

describe("form token", () => {
  const t0 = 1_800_000_000_000;

  it("enforces the minimum and maximum age", () => {
    const token = createFormToken(SECRET, t0);
    expect(verifyFormToken(token, SECRET, t0 + 1_000)).toEqual({ ok: false, reason: "too_fast" });
    expect(verifyFormToken(token, SECRET, t0 + 3_000)).toEqual({ ok: true });
    expect(verifyFormToken(token, SECRET, t0 + 25 * 3_600_000)).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects tampering, wrong secrets, future timestamps and junk", () => {
    const token = createFormToken(SECRET, t0);
    const [, nonce, sig] = token.split(".");
    const earlier = `${Buffer.from(String(t0 - 60_000)).toString("base64url")}.${nonce}.${sig}`;
    expect(verifyFormToken(earlier, SECRET, t0 + 5_000).ok).toBe(false);
    expect(verifyFormToken(token, "y".repeat(40), t0 + 5_000).ok).toBe(false);
    expect(verifyFormToken(createFormToken(SECRET, t0 + 60_000), SECRET, t0)).toEqual({ ok: false, reason: "invalid" });
    for (const junk of ["", "a.b", "a.b.c", "x".repeat(500)]) {
      expect(verifyFormToken(junk, SECRET, t0)).toEqual({ ok: false, reason: "invalid" });
    }
  });
});

describe("rate limiter", () => {
  it("keeps memory bounded by evicting the least recently used keys", () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 5, windowMs: 1_000, maxKeys: 3 });
    for (const key of ["a", "b", "c", "d"]) limiter.consume(key, 0);
    expect(limiter.size).toBe(3);
  });

  it("returns how long to wait when blocked", () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 1, windowMs: 1_000, maxKeys: 10 });
    limiter.consume("a", 100);
    expect(limiter.consume("a", 400)).toEqual({ allowed: false, retryAfterMs: 700 });
  });
});

describe("client key", () => {
  const headers = (values: Record<string, string>) => new Headers(values);

  it("prefers platform headers and validates the address", () => {
    expect(clientKeyFromHeaders(headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("ip4:1.2.3.4");
    expect(clientKeyFromHeaders(headers({ "x-real-ip": "5.6.7.8", "x-forwarded-for": "1.2.3.4" }))).toBe("ip4:5.6.7.8");
    expect(clientKeyFromHeaders(headers({ "x-forwarded-for": "not-an-ip" }))).toBe("unknown");
    expect(clientKeyFromHeaders(headers({}))).toBe("unknown");
  });

  it("groups IPv6 addresses by /64", () => {
    expect(ipv6Prefix64("2001:db8:abcd:12::1")).toBe("2001:0db8:abcd:0012");
    expect(ipv6Prefix64("2001:db8::1")).toBe("2001:0db8:0000:0000");
    expect(ipv6Prefix64("::ffff:1.2.3.4")).toBe("v4:1.2.3.4");
    expect(clientKeyFromHeaders(headers({ "x-real-ip": "2001:db8:abcd:12:aaaa::1" }))).toBe(
      clientKeyFromHeaders(headers({ "x-real-ip": "2001:db8:abcd:12:bbbb::2" })),
    );
  });
});

describe("server env", () => {
  const valid = {
    SMTP_HOST: "smtp.example.com",
    SMTP_PORT: "465",
    SMTP_USER: "leads@example.com",
    SMTP_PASS: "secret-value",
    LEADS_TO_EMAIL: "a@example.com, b@example.com",
    FORM_TOKEN_SECRET: SECRET,
  };

  it("parses valid settings", () => {
    const env = getServerEnv(valid);
    expect(env.smtp).toMatchObject({ host: "smtp.example.com", port: 465, secure: true });
    expect(env.leadsTo).toEqual(["a@example.com", "b@example.com"]);
    expect(getServerEnv({ ...valid, SMTP_PORT: "587" }).smtp.secure).toBe(false);
  });

  it("names the bad keys without revealing values", () => {
    try {
      getServerEnv({ ...valid, SMTP_PASS: "", SMTP_PORT: "99999", FORM_TOKEN_SECRET: "short" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect([...(error as ConfigError).invalidKeys].sort()).toEqual(["FORM_TOKEN_SECRET", "SMTP_PASS", "SMTP_PORT"]);
      expect((error as Error).message).not.toContain("short");
    }
  });
});
