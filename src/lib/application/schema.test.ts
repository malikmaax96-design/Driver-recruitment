import { describe, expect, it } from "vitest";
import { VALID_CITY_FIELDS } from "@/test/fixtures";
import { FIELD } from "./fields";
import { MESSAGES, createApplicationSchema, validateApplication } from "./schema";

const schema = createApplicationSchema({ liveSlugs: ["aberdeen", "dover"], nationwideLocation: "uk" });
const validate = (overrides: Record<string, string | undefined>) =>
  validateApplication(schema, { ...VALID_CITY_FIELDS, ...overrides });

describe("application schema", () => {
  it("accepts a valid city application and normalises values", () => {
    const result = validate({});
    expect(result).toEqual({
      ok: true,
      application: {
        fullName: "Jane O'Neil-Smith",
        mobile: "+447123456789",
        email: "jane.smith@example.co.uk",
        postcode: "AB10 1AB",
        ownVan: "yes",
        licenceYears: "3-5",
        multiDropExperience: "no",
        startDate: "1-week",
        location: "aberdeen",
        area: { kind: "location", slug: "aberdeen" },
      },
    });
  });

  it.each([
    ["+44 7123 456789"],
    ["0044 7123-456-789"],
    ["(07123) 456789"],
    ["447123456789"],
  ])("accepts UK mobile format %s", (mobile) => {
    const result = validate({ [FIELD.mobile]: mobile });
    expect(result.ok && result.application.mobile).toBe("+447123456789");
  });

  it("collapses extra whitespace in the name", () => {
    const result = validate({ [FIELD.fullName]: "  Jane    Smith " });
    expect(result.ok && result.application.fullName).toBe("Jane Smith");
  });

  // One case per field that can be invalid.
  it.each<[string, string | undefined, string]>([
    [FIELD.fullName, undefined, MESSAGES.fullName],
    [FIELD.fullName, "J", MESSAGES.fullName],
    [FIELD.fullName, "Jane <script>", MESSAGES.fullName],
    [FIELD.fullName, "Jane123", MESSAGES.fullName],
    [FIELD.fullName, "Jane\r\nBcc: victim@example.com", MESSAGES.oneLine],
    [FIELD.fullName, "a".repeat(101), "Keep your name under 100 characters"],
    [FIELD.fullName, "a".repeat(5000), MESSAGES.fullName],
    [FIELD.mobile, undefined, MESSAGES.mobile],
    [FIELD.mobile, "01224 123456", MESSAGES.mobile],
    [FIELD.mobile, "0712345678", MESSAGES.mobile],
    [FIELD.mobile, "+1 555 123 4567", MESSAGES.mobile],
    [FIELD.email, undefined, MESSAGES.email],
    [FIELD.email, "not-an-email", MESSAGES.email],
    [FIELD.email, "jane@example.com\r\nBcc: x@y.com", MESSAGES.oneLine],
    [FIELD.email, "jane@example.com\nBcc: x@y.com", MESSAGES.oneLine],
    [FIELD.postcode, undefined, MESSAGES.postcode],
    [FIELD.postcode, "12345", MESSAGES.postcode],
    [FIELD.postcode, "AB21", MESSAGES.postcode],
    [FIELD.ownVan, undefined, MESSAGES.ownVan],
    [FIELD.ownVan, "maybe", MESSAGES.ownVan],
    [FIELD.licenceYears, undefined, MESSAGES.licenceYears],
    [FIELD.licenceYears, "20", MESSAGES.licenceYears],
    [FIELD.multiDropExperience, undefined, MESSAGES.multiDropExperience],
    [FIELD.startDate, undefined, MESSAGES.startDate],
    [FIELD.startDate, "never", MESSAGES.startDate],
    [FIELD.consent, undefined, MESSAGES.consent],
    [FIELD.consent, "no", MESSAGES.consent],
    [FIELD.location, "maidstone", MESSAGES.location],
    [FIELD.location, undefined, MESSAGES.location],
  ])("rejects %s = %j", (field, value, message) => {
    const result = validate({ [field]: value });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors[field as keyof typeof result.fieldErrors]).toBe(message);
  });

  it("reports every invalid field at once", () => {
    const result = validateApplication(schema, { [FIELD.location]: "aberdeen" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(
        [
          FIELD.fullName,
          FIELD.mobile,
          FIELD.email,
          FIELD.postcode,
          FIELD.ownVan,
          FIELD.licenceYears,
          FIELD.multiDropExperience,
          FIELD.startDate,
          FIELD.consent,
        ].sort(),
      );
    }
  });

  describe("city page", () => {
    it("uses the page's city as the area and ignores a posted preferredArea", () => {
      const result = validate({ [FIELD.preferredArea]: "dover" });
      expect(result.ok && result.application.area).toEqual({ kind: "location", slug: "aberdeen" });
    });
  });

  describe("nationwide page", () => {
    const nationwide = (overrides: Record<string, string | undefined>) =>
      validate({ [FIELD.location]: "uk", ...overrides });

    it("reports a missing area together with other field errors", () => {
      const result = validateApplication(schema, { [FIELD.location]: "uk" });
      expect(!result.ok && result.fieldErrors[FIELD.preferredArea]).toBe(MESSAGES.preferredArea);
      expect(!result.ok && result.fieldErrors[FIELD.fullName]).toBe(MESSAGES.fullName);
    });

    it("requires an area", () => {
      const result = nationwide({});
      expect(!result.ok && result.fieldErrors[FIELD.preferredArea]).toBe(MESSAGES.preferredArea);
    });

    it("rejects an area that is not live", () => {
      const result = nationwide({ [FIELD.preferredArea]: "maidstone" });
      expect(!result.ok && result.fieldErrors[FIELD.preferredArea]).toBe(MESSAGES.preferredArea);
    });

    it("accepts a live city", () => {
      const result = nationwide({ [FIELD.preferredArea]: "dover" });
      expect(result.ok && result.application.area).toEqual({ kind: "location", slug: "dover" });
    });

    it("requires a postcode for Other area", () => {
      const result = nationwide({ [FIELD.preferredArea]: "other" });
      expect(!result.ok && result.fieldErrors[FIELD.otherAreaPostcode]).toBe(MESSAGES.otherAreaPostcode);
    });

    it("rejects an invalid Other area postcode", () => {
      const result = nationwide({ [FIELD.preferredArea]: "other", [FIELD.otherAreaPostcode]: "nowhere" });
      expect(!result.ok && result.fieldErrors[FIELD.otherAreaPostcode]).toBe(MESSAGES.otherAreaPostcode);
    });

    it.each([
      ["ab21", "AB21"],
      ["me14 1aa", "ME14 1AA"],
      ["hp11aa", "HP1 1AA"],
    ])("accepts Other area postcode %s", (input, expected) => {
      const result = nationwide({ [FIELD.preferredArea]: "other", [FIELD.otherAreaPostcode]: input });
      expect(result.ok && result.application.area).toEqual({ kind: "other", postcode: expected });
    });
  });
});
