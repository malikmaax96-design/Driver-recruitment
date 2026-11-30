import { ATTRIBUTION_PARAMS, FIELD, LIMITS, VALIDATED_FIELDS, type AttributionParam } from "./fields";
import { cleanText } from "./normalize";

/**
 * Reads the validated fields from a FormData as plain strings.
 * Empty values become undefined; non-string values (files) are ignored.
 */
export function readApplicationFields(formData: FormData): Record<string, string | undefined> {
  const record: Record<string, string | undefined> = {};
  for (const name of VALIDATED_FIELDS) {
    const value = formData.get(name);
    record[name] = typeof value === "string" && value.length > 0 ? value : undefined;
  }
  return record;
}

export function readString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export type Attribution = Partial<Record<AttributionParam, string>>;

// gclid values are URL-safe base64; UTM values are free text chosen by us in Google Ads.
const GCLID_PATTERN = /^[A-Za-z0-9_-]{1,200}$/;

/**
 * Tracking parameters are best-effort: invalid values are dropped rather
 * than blocking a real driver's application.
 */
export function sanitizeAttribution(read: (name: AttributionParam) => string | null | undefined): Attribution {
  const attribution: Attribution = {};
  for (const name of ATTRIBUTION_PARAMS) {
    const raw = read(name);
    if (typeof raw !== "string" || raw.length === 0 || raw.length > LIMITS.rawMax) continue;
    const value = cleanText(raw);
    if (value.length === 0 || value.length > LIMITS.attributionMax) continue;
    if (name === FIELD.gclid && !GCLID_PATTERN.test(value)) continue;
    attribution[name] = value;
  }
  return attribution;
}
