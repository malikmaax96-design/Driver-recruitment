import { describe, expect, it, vi } from "vitest";
import type { LocationConfig } from "@/config/locations";
import { VALID_CITY_FIELDS, toFormData } from "@/test/fixtures";
import { FIELD } from "../application/fields";
import { createApplicationSchema } from "../application/schema";
import type { EmailMessage } from "../email/application-email";
import { MailSendError, type Mailer } from "../email/smtp-mailer";
import { ConfigError } from "./env";
import { createFormToken, verifyFormToken } from "./form-token";
import type { Logger } from "./logger";
import { processApplication, type ProcessDeps } from "./process-application";
import { SlidingWindowRateLimiter } from "./rate-limit";

const SECRET = "test-secret-test-secret-test-secret-1234";
const T0 = Date.parse("2026-11-30T12:00:00Z");
const ID = "0b6b7c1e-1f7a-4bb3-9d5e-0e6f9e3a1c2d";

const LOCATIONS: LocationConfig[] = [
  {
    slug: "aberdeen",
    city: "Aberdeen",
    depotArea: "Dyce",
    live: true,
    pay: { ownVan: { amountGbp: 180, upTo: true }, noVan: { amountGbp: 100, upTo: false } },
  },
];

interface Harness {
  deps: ProcessDeps;
  sent: EmailMessage[];
  logs: { level: string; event: string; fields: Record<string, unknown> }[];
  setNow: (ms: number) => void;
}

function harness(options: { mailer?: Mailer; getMailer?: () => Mailer; limit?: number } = {}): Harness {
  let now = T0;
  const sent: EmailMessage[] = [];
  const logs: Harness["logs"] = [];
  const logger: Logger = { log: (level, event, fields = {}) => logs.push({ level, event, fields }) };
  const mailer: Mailer = options.mailer ?? { send: async (m) => void sent.push(m) };
  const deps: ProcessDeps = {
    now: () => now,
    newId: () => ID,
    schema: createApplicationSchema({ liveSlugs: ["aberdeen"], nationwideLocation: "uk" }),
    locations: LOCATIONS,
    nationwideLocation: "uk",
    verifyToken: (token, ms) => verifyFormToken(token, SECRET, ms),
    rateLimiter: new SlidingWindowRateLimiter({ limit: options.limit ?? 5, windowMs: 600_000, maxKeys: 100 }),
    getMailer: options.getMailer ?? (() => mailer),
    logger,
  };
  return { deps, sent, logs, setNow: (ms) => (now = ms) };
}

/** A submission whose form was opened `ageMs` before "now". */
function submission(fields: Record<string, string | undefined> = {}, ageMs = 10_000): FormData {
  return toFormData({ ...VALID_CITY_FIELDS, [FIELD.formToken]: createFormToken(SECRET, T0 - ageMs), ...fields });
}

const PERSONAL_DATA = ["Jane", "O'Neil", "07123", "+447123456789", "jane.smith", "AB10", "1.2.3.4"];

function expectNoPersonalData(logs: Harness["logs"]): void {
  const serialized = JSON.stringify(logs).toLowerCase();
  for (const value of PERSONAL_DATA) expect(serialized).not.toContain(value.toLowerCase());
}

describe("processApplication", () => {
  it("sends one email for a valid submission", async () => {
    const h = harness();
    const result = await processApplication(submission({ gclid: "Cj0_abc", utm_source: "google" }), "ip4:1.2.3.4", h.deps);

    expect(result).toEqual({ status: "sent", location: "aberdeen", submissionId: ID });
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0]?.subject).toBe("New driver application - Aberdeen - Jane O'Neil-Smith");
    expect(h.sent[0]?.replyTo).toEqual({ name: "Jane O'Neil-Smith", address: "jane.smith@example.co.uk" });
    expect(h.sent[0]?.text).toContain("gclid: Cj0_abc");
    expect(h.sent[0]?.text).toContain("utm_source: google");
    expect(h.sent[0]?.text).toContain("Applied from page: /drive/aberdeen (Aberdeen page)");
    expectNoPersonalData(h.logs);
  });

  it("uses the chosen area in the subject on the nationwide page", async () => {
    const h = harness();
    await processApplication(
      submission({ [FIELD.location]: "uk", [FIELD.preferredArea]: "other", [FIELD.otherAreaPostcode]: "me14" }),
      "k",
      h.deps,
    );
    expect(h.sent[0]?.subject).toBe("New driver application - Other area (ME14) - Jane O'Neil-Smith");
  });

  it("drops invalid tracking values instead of rejecting the application", async () => {
    const h = harness();
    const result = await processApplication(submission({ gclid: "bad value <script>" }), "k", h.deps);
    expect(result.status).toBe("sent");
    expect(h.sent[0]?.text).toContain("gclid: (not provided)");
  });

  it.each([
    [FIELD.fullName, ""],
    [FIELD.mobile, "12345"],
    [FIELD.email, "nope"],
    [FIELD.postcode, "XYZ"],
    [FIELD.ownVan, ""],
    [FIELD.licenceYears, ""],
    [FIELD.multiDropExperience, ""],
    [FIELD.startDate, ""],
    [FIELD.consent, ""],
  ])("rejects an invalid %s without sending", async (field, value) => {
    const h = harness();
    const result = await processApplication(submission({ [field]: value }), "k", h.deps);
    expect(result.status).toBe("invalid");
    if (result.status === "invalid") expect(Object.keys(result.fieldErrors)).toEqual([field]);
    expect(h.sent).toHaveLength(0);
  });

  it("silently discards a filled honeypot (looks like success, sends nothing)", async () => {
    const h = harness();
    const result = await processApplication(submission({ [FIELD.honeypot]: "https://spam.example" }), "k", h.deps);
    expect(result).toEqual({ status: "discarded", location: "aberdeen" });
    expect(h.sent).toHaveLength(0);
  });

  it("rejects a form sent in under 3 seconds", async () => {
    const h = harness();
    const result = await processApplication(submission({}, 2_999), "k", h.deps);
    expect(result).toEqual({ status: "rejected", reason: "too_fast" });
    expect(h.sent).toHaveLength(0);
  });

  it("accepts a form sent at exactly 3 seconds", async () => {
    const h = harness();
    const result = await processApplication(submission({}, 3_000), "k", h.deps);
    expect(result.status).toBe("sent");
  });

  it("rejects a missing or forged timing token", async () => {
    const h = harness();
    expect(await processApplication(submission({ [FIELD.formToken]: "" }), "k", h.deps)).toEqual({
      status: "rejected",
      reason: "token_invalid",
    });
    const forged = createFormToken("another-secret-another-secret-12345678", T0 - 60_000);
    expect(await processApplication(submission({ [FIELD.formToken]: forged }), "k", h.deps)).toEqual({
      status: "rejected",
      reason: "token_invalid",
    });
    expect(h.sent).toHaveLength(0);
  });

  it("reports a failed email send and logs it without personal data", async () => {
    const h = harness({
      mailer: {
        send: () => Promise.reject(new MailSendError("EAUTH", 535, "AUTH PLAIN", 1)),
      },
    });
    const result = await processApplication(submission(), "ip4:1.2.3.4", h.deps);

    expect(result).toEqual({ status: "failed", reason: "email_failed" });
    const failure = h.logs.find((l) => l.event === "application_email_failed");
    expect(failure?.level).toBe("error");
    expect(failure?.fields).toMatchObject({ code: "EAUTH", responseCode: 535, smtpCommand: "AUTH PLAIN", submissionId: ID });
    expectNoPersonalData(h.logs);
  });

  it("does not leak a raw error message into the logs", async () => {
    const h = harness({
      mailer: { send: () => Promise.reject(new Error("550 Mailbox jane.smith@example.co.uk unavailable")) },
    });
    const result = await processApplication(submission(), "k", h.deps);
    expect(result.status).toBe("failed");
    expectNoPersonalData(h.logs);
  });

  it("reports missing SMTP configuration as a failure", async () => {
    const h = harness({
      getMailer: () => {
        throw new ConfigError(["SMTP_HOST"]);
      },
    });
    const result = await processApplication(submission(), "k", h.deps);
    expect(result).toEqual({ status: "failed", reason: "config" });
  });

  it("allows 5 sends per client per 10 minutes, then blocks", async () => {
    const h = harness();
    for (let i = 0; i < 5; i++) {
      expect((await processApplication(submission(), "ip4:1.2.3.4", h.deps)).status).toBe("sent");
    }
    expect(await processApplication(submission(), "ip4:1.2.3.4", h.deps)).toEqual({
      status: "rejected",
      reason: "rate_limited",
    });
    expect((await processApplication(submission(), "ip4:5.6.7.8", h.deps)).status).toBe("sent");

    h.setNow(T0 + 600_001);
    expect((await processApplication(submission({}, 600_000 + 10_000), "ip4:1.2.3.4", h.deps)).status).toBe("sent");
    expect(h.sent).toHaveLength(7);
  });

  it("does not count invalid submissions against the rate limit", async () => {
    const h = harness({ limit: 1 });
    await processApplication(submission({ [FIELD.email]: "bad" }), "k", h.deps);
    expect((await processApplication(submission(), "k", h.deps)).status).toBe("sent");
  });

  it("ignores file uploads posted in place of text fields", async () => {
    const h = harness();
    const formData = submission();
    formData.set(FIELD.fullName, new Blob(["Jane Smith"]), "name.txt");
    const result = await processApplication(formData, "k", h.deps);
    expect(result.status).toBe("invalid");
  });

  it("never calls the mailer twice for one submission", async () => {
    const send = vi.fn(async () => undefined);
    const h = harness({ mailer: { send } });
    await processApplication(submission(), "k", h.deps);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
