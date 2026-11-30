import { describe, expect, it } from "vitest";
import type { Application } from "../application/schema";
import { buildApplicationEmail } from "./application-email";
import { escapeHtml, toHeaderText } from "./escape";

const application: Application = {
  fullName: "Jane Smith",
  mobile: "+447123456789",
  email: "jane@example.com",
  postcode: "AB10 1AB",
  ownVan: "no",
  licenceYears: "5-plus",
  multiDropExperience: "yes",
  startDate: "immediately",
  location: "uk",
  area: { kind: "location", slug: "aberdeen" },
};

const build = (overrides: Partial<Parameters<typeof buildApplicationEmail>[0]> = {}) =>
  buildApplicationEmail({
    application,
    attribution: { gclid: "Cj0KCQ_abc-123", utm_source: "google", utm_campaign: "aberdeen <b>" },
    areaLabel: "Aberdeen",
    pageLabel: "/drive (nationwide page)",
    submittedAt: new Date("2026-11-30T12:00:00Z"),
    submissionId: "0b6b7c1e-1f7a-4bb3-9d5e-0e6f9e3a1c2d",
    ...overrides,
  });

describe("application email", () => {
  it("uses the required subject format with the chosen area", () => {
    expect(build().subject).toBe("New driver application - Aberdeen - Jane Smith");
    expect(build({ areaLabel: "Other area (AB21)" }).subject).toBe(
      "New driver application - Other area (AB21) - Jane Smith",
    );
  });

  it("sets Reply-To to the applicant as a structured address", () => {
    expect(build().replyTo).toEqual({ name: "Jane Smith", address: "jane@example.com" });
  });

  it("lists every field, the page, gclid and UTM values", () => {
    const { text } = build();
    for (const line of [
      "Area wanted: Aberdeen",
      "Full name: Jane Smith",
      "Mobile: 07123 456789",
      "Email: jane@example.com",
      "Home postcode: AB10 1AB",
      "Own van: No",
      "Years holding full UK licence: More than 5 years",
      "Multi-drop experience: Yes",
      "Can start: Immediately",
      "Consent to be contacted: Yes",
      "Applied from page: /drive (nationwide page)",
      "gclid: Cj0KCQ_abc-123",
      "utm_source: google",
      "utm_medium: (not provided)",
      "utm_campaign: aberdeen <b>",
      "Reference: 0b6b7c1e-1f7a-4bb3-9d5e-0e6f9e3a1c2d",
    ]) {
      expect(text).toContain(line);
    }
    expect(text).toMatch(/Submitted: Monday,? 30 November 2026/);
  });

  it("escapes user-controlled values in the HTML body", () => {
    const { html } = build({
      application: { ...application, fullName: `<img src=x onerror="alert(1)">` },
    });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("aberdeen &lt;b&gt;");
  });

  it("can never put a line break into the subject", () => {
    const { subject } = build({
      application: { ...application, fullName: "Jane\r\nBcc: victim@example.com" },
      areaLabel: "Aberdeen\nX-Injected: yes",
    });
    expect(subject).not.toMatch(/[\r\n]/);
  });
});

describe("escape helpers", () => {
  it("escapes all HTML special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });

  it("produces single-line, length-capped header text", () => {
    expect(toHeaderText("a\r\nb\tc\u0000d")).toBe("a b cd");
    expect(toHeaderText("x".repeat(500), 10)).toHaveLength(10);
  });
});

describe("SMTP retry policy", () => {
  it("retries only when the message was certainly not accepted", async () => {
    const { isSafeToRetry } = await import("./smtp-mailer");
    expect(isSafeToRetry({ code: "ECONNECTION" })).toBe(true);
    expect(isSafeToRetry({ code: "ESOCKET", command: "CONN" })).toBe(true);
    expect(isSafeToRetry({ code: "EENVELOPE", responseCode: 451, command: "RCPT TO" })).toBe(true);
    expect(isSafeToRetry({ code: "EAUTH", responseCode: 535, command: "AUTH PLAIN" })).toBe(false);
    expect(isSafeToRetry({ code: "ESOCKET", command: "DATA" })).toBe(false);
    expect(isSafeToRetry({ code: "ETIMEDOUT", command: "DATA" })).toBe(false);
  });
});
