import * as z from "zod/mini";
import {
  FIELD,
  LICENCE_YEARS_OPTIONS,
  LIMITS,
  OTHER_AREA,
  START_DATE_OPTIONS,
  VALIDATED_FIELDS,
  YES_NO_OPTIONS,
  optionValues,
  type LicenceYears,
  type StartDate,
  type ValidatedField,
  type YesNo,
} from "./fields";
import {
  UK_MOBILE_E164,
  UK_POSTCODE,
  UK_POSTCODE_OR_DISTRICT,
  cleanText,
  hasLineBreak,
  normalizeUkMobile,
  normalizeUkPostcode,
} from "./normalize";

/**
 * The one validation schema for the application form. The client runs it for
 * instant feedback; the server runs it again as the real check.
 * Client-safe: built on zod/mini to keep the browser bundle small.
 */

export const MESSAGES = {
  fullName: "Enter your full name (letters only)",
  mobile: "Enter a UK mobile number, like 07123 456789",
  email: "Enter a valid email address, like name@example.com",
  postcode: "Enter a valid UK postcode, like AB10 1AB",
  ownVan: "Choose yes or no",
  licenceYears: "Choose how long you have held a full UK licence",
  multiDropExperience: "Choose yes or no",
  startDate: "Choose when you can start",
  consent: "Tick the box to agree, so we can contact you",
  preferredArea: "Choose the area you want to work in",
  otherAreaPostcode: "Enter a UK postcode or postcode area, like AB21",
  oneLine: "Please keep this on one line",
  location: "Something went wrong with this page. Please reload it and try again.",
} as const;

// Starts and ends with a letter (or a trailing "."), allows spaces, hyphens, apostrophes and dots between.
const NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’. -]*[\p{L}\p{M}.]$|^\p{L}$/u;

/** A required string with a hard raw-length cap applied before any other check. */
const requiredText = (message: string) =>
  z.string({ error: message }).check(z.maxLength(LIMITS.rawMax, { error: message, abort: true }));

const fullName = requiredText(MESSAGES.fullName).check(
  z.refine((v) => !hasLineBreak(v), { error: MESSAGES.oneLine, abort: true }),
  z.overwrite(cleanText),
  z.minLength(2, { error: MESSAGES.fullName }),
  z.maxLength(LIMITS.fullNameMax, { error: `Keep your name under ${LIMITS.fullNameMax} characters` }),
  z.regex(NAME_PATTERN, { error: MESSAGES.fullName }),
);

const mobile = requiredText(MESSAGES.mobile).check(
  z.overwrite(normalizeUkMobile),
  z.regex(UK_MOBILE_E164, { error: MESSAGES.mobile }),
);

const email = requiredText(MESSAGES.email).check(
  z.refine((v) => !hasLineBreak(v), { error: MESSAGES.oneLine, abort: true }),
  z.trim(),
  z.toLowerCase(),
  z.maxLength(LIMITS.emailMax, { error: MESSAGES.email }),
  z.email({ error: MESSAGES.email }),
);

const postcode = requiredText(MESSAGES.postcode).check(
  z.overwrite(normalizeUkPostcode),
  z.regex(UK_POSTCODE, { error: MESSAGES.postcode }),
);

const otherAreaPostcode = z.string().check(
  z.maxLength(LIMITS.rawMax, { error: MESSAGES.otherAreaPostcode }),
  z.overwrite(normalizeUkPostcode),
);

const yesNo = (message: string) => z.enum(optionValues<YesNo>(YES_NO_OPTIONS), { error: message });

export type ApplicationArea =
  | { readonly kind: "location"; readonly slug: string }
  | { readonly kind: "other"; readonly postcode: string };

export interface Application {
  readonly fullName: string;
  /** E.164, e.g. +447123456789 */
  readonly mobile: string;
  readonly email: string;
  readonly postcode: string;
  readonly ownVan: YesNo;
  readonly licenceYears: LicenceYears;
  readonly multiDropExperience: YesNo;
  readonly startDate: StartDate;
  /** Page the form was sent from: a live location slug, or NATIONWIDE_LOCATION. */
  readonly location: string;
  /** Where the driver wants to work. */
  readonly area: ApplicationArea;
}

export interface SchemaOptions {
  /** Slugs of the live locations. */
  readonly liveSlugs: readonly string[];
  /** Hidden `location` value used by the nationwide page. */
  readonly nationwideLocation: string;
}

export function createApplicationSchema({ liveSlugs, nationwideLocation }: SchemaOptions) {
  const liveSlugSet = new Set(liveSlugs);
  const locationValues = [nationwideLocation, ...liveSlugs] as [string, ...string[]];
  const areaValues: readonly string[] = [...liveSlugs, OTHER_AREA];

  const shape = z
    .object({
      [FIELD.fullName]: fullName,
      [FIELD.mobile]: mobile,
      [FIELD.email]: email,
      [FIELD.postcode]: postcode,
      [FIELD.ownVan]: yesNo(MESSAGES.ownVan),
      [FIELD.licenceYears]: z.enum(optionValues<LicenceYears>(LICENCE_YEARS_OPTIONS), {
        error: MESSAGES.licenceYears,
      }),
      [FIELD.multiDropExperience]: yesNo(MESSAGES.multiDropExperience),
      [FIELD.startDate]: z.enum(optionValues<StartDate>(START_DATE_OPTIONS), { error: MESSAGES.startDate }),
      [FIELD.consent]: z.literal("yes", { error: MESSAGES.consent }),
      [FIELD.location]: z.enum(locationValues, { error: MESSAGES.location }),
      [FIELD.preferredArea]: z.optional(z.string().check(z.maxLength(LIMITS.rawMax))),
      [FIELD.otherAreaPostcode]: z.optional(otherAreaPostcode),
    })
    .check(
      // Cross-field rule for the nationwide page. `when` makes it run even if other fields are
      // invalid, so the driver sees every problem at once; values are therefore read defensively.
      z.superRefine(
        (data, ctx) => {
          const raw = data as Partial<Record<string, unknown>>;
          if (raw[FIELD.location] !== nationwideLocation) return; // City pages: the area is the page's city.
          const area = raw[FIELD.preferredArea];
          if (typeof area !== "string" || !areaValues.includes(area)) {
            ctx.addIssue({ code: "custom", path: [FIELD.preferredArea], message: MESSAGES.preferredArea });
            return;
          }
          const otherPostcode = raw[FIELD.otherAreaPostcode];
          if (area === OTHER_AREA && (typeof otherPostcode !== "string" || !UK_POSTCODE_OR_DISTRICT.test(otherPostcode))) {
            ctx.addIssue({ code: "custom", path: [FIELD.otherAreaPostcode], message: MESSAGES.otherAreaPostcode });
          }
        },
        { when: (payload) => typeof payload.value === "object" && payload.value !== null },
      ),
    );

  return z.pipe(
    shape,
    z.transform((data): Application => {
      let area: ApplicationArea;
      if (data.location !== nationwideLocation) {
        area = { kind: "location", slug: data.location };
      } else if (data.preferredArea !== undefined && liveSlugSet.has(data.preferredArea)) {
        area = { kind: "location", slug: data.preferredArea };
      } else {
        area = { kind: "other", postcode: data.otherAreaPostcode ?? "" };
      }
      return {
        fullName: data.fullName,
        mobile: data.mobile,
        email: data.email,
        postcode: data.postcode,
        ownVan: data.ownVan,
        licenceYears: data.licenceYears,
        multiDropExperience: data.multiDropExperience,
        startDate: data.startDate,
        location: data.location,
        area,
      };
    }),
  );
}

export type ApplicationSchema = ReturnType<typeof createApplicationSchema>;
export type FieldErrors = Partial<Record<ValidatedField, string>>;

const VALIDATED_FIELD_SET: ReadonlySet<string> = new Set(VALIDATED_FIELDS);

/** First error message per field. */
export function toFieldErrors(issues: readonly z.core.$ZodIssue[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && VALIDATED_FIELD_SET.has(key)) {
      const field = key as ValidatedField;
      errors[field] ??= issue.message;
    }
  }
  return errors;
}

export type ValidationResult =
  | { readonly ok: true; readonly application: Application }
  | { readonly ok: false; readonly fieldErrors: FieldErrors };

export function validateApplication(schema: ApplicationSchema, input: Record<string, unknown>): ValidationResult {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, application: result.data };
  return { ok: false, fieldErrors: toFieldErrors(result.error.issues) };
}
