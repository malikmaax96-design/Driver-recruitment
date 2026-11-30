/**
 * Form field names, answer options and labels. Shared by the client form,
 * the server-side schema and the email so they can never drift apart.
 * Client-safe: no Node or server imports.
 */

export const FIELD = {
  fullName: "fullName",
  mobile: "mobile",
  email: "email",
  postcode: "postcode",
  ownVan: "ownVan",
  licenceYears: "licenceYears",
  multiDropExperience: "multiDropExperience",
  startDate: "startDate",
  consent: "consent",
  preferredArea: "preferredArea",
  otherAreaPostcode: "otherAreaPostcode",
  location: "location",
  // Hidden attribution fields (names match the URL parameters).
  gclid: "gclid",
  utmSource: "utm_source",
  utmMedium: "utm_medium",
  utmCampaign: "utm_campaign",
  // Anti-spam.
  formToken: "formToken",
  honeypot: "companyWebsite",
} as const;

export const ATTRIBUTION_PARAMS = [FIELD.gclid, FIELD.utmSource, FIELD.utmMedium, FIELD.utmCampaign] as const;
export type AttributionParam = (typeof ATTRIBUTION_PARAMS)[number];

/** Fields validated by the schema (and that can show an error message). */
export const VALIDATED_FIELDS = [
  FIELD.fullName,
  FIELD.mobile,
  FIELD.email,
  FIELD.postcode,
  FIELD.ownVan,
  FIELD.licenceYears,
  FIELD.multiDropExperience,
  FIELD.startDate,
  FIELD.consent,
  FIELD.preferredArea,
  FIELD.otherAreaPostcode,
  FIELD.location,
] as const;
export type ValidatedField = (typeof VALIDATED_FIELDS)[number];

export interface Option<V extends string> {
  readonly value: V;
  readonly label: string;
}

export const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const satisfies readonly Option<string>[];

export const LICENCE_YEARS_OPTIONS = [
  { value: "under-1", label: "Less than 1 year" },
  { value: "1-2", label: "1 to 2 years" },
  { value: "3-5", label: "3 to 5 years" },
  { value: "5-plus", label: "More than 5 years" },
] as const satisfies readonly Option<string>[];

export const START_DATE_OPTIONS = [
  { value: "immediately", label: "Immediately" },
  { value: "1-week", label: "Within 1 week" },
  { value: "2-weeks", label: "Within 2 weeks" },
  { value: "1-month-plus", label: "In 1 month or more" },
] as const satisfies readonly Option<string>[];

export const OTHER_AREA = "other";

export type YesNo = (typeof YES_NO_OPTIONS)[number]["value"];
export type LicenceYears = (typeof LICENCE_YEARS_OPTIONS)[number]["value"];
export type StartDate = (typeof START_DATE_OPTIONS)[number]["value"];

export function optionValues<V extends string>(options: readonly Option<V>[]): [V, ...V[]] {
  const values = options.map((o) => o.value);
  if (values.length === 0) throw new Error("Option list must not be empty");
  return values as [V, ...V[]];
}

export function optionLabel<V extends string>(options: readonly Option<V>[], value: V): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export const LIMITS = {
  fullNameMax: 100,
  emailMax: 254,
  attributionMax: 200,
  /** Hard cap on any raw text value before it is even parsed. */
  rawMax: 300,
} as const;
