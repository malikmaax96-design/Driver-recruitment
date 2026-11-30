/** Pure text normalisers shared by client and server validation. */

/** Builds a character class from code-point ranges (keeps invisible characters out of the source). */
function charClass(ranges: readonly (readonly [number, number])[], flags = ""): RegExp {
  const hex = (cp: number) => `\\u{${cp.toString(16)}}`;
  const body = ranges.map(([from, to]) => (from === to ? hex(from) : `${hex(from)}-${hex(to)}`)).join("");
  return new RegExp(`[${body}]`, `u${flags}`);
}

// CR, LF, LINE SEPARATOR, PARAGRAPH SEPARATOR.
const LINE_BREAK = charClass([[0x0a, 0x0a], [0x0d, 0x0d], [0x2028, 0x2029]]);
// C0/C1 control characters, zero-width characters, bidi overrides/isolates and the BOM.
const CONTROL_CHARS = charClass(
  [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x202a, 0x202e], [0x2066, 0x2069], [0xfeff, 0xfeff]],
  "g",
);

export function hasLineBreak(value: string): boolean {
  return LINE_BREAK.test(value);
}

export function stripControlChars(value: string): string {
  return value.replace(CONTROL_CHARS, "");
}

/** Removes control characters, collapses runs of whitespace and trims. */
export function cleanText(value: string): string {
  return stripControlChars(value.replace(/\s+/g, " ")).trim();
}

/** "07123 456 789", "+44 7123 456789", "(0044)7123-456789" → "+447123456789" (or compacted input if not a UK mobile). */
export function normalizeUkMobile(value: string): string {
  const compact = value.replace(/[\s().-]/g, "");
  const match = /^(?:\+44|0044|44|0)(7\d{9})$/.exec(compact);
  return match ? `+44${match[1]}` : compact;
}

export const UK_MOBILE_E164 = /^\+447\d{9}$/;

/** "+447123456789" → "07123 456789" for display. */
export function formatUkMobile(e164: string): string {
  const national = `0${e164.slice(3)}`;
  return `${national.slice(0, 5)} ${national.slice(5)}`;
}

// Outward code formats: A9, A99, A9A, AA9, AA99, AA9A. Inward: 9AA.
const OUTWARD = "(?:[A-PR-UWYZ][0-9][0-9A-HJKPSTUW]?|[A-PR-UWYZ][A-HK-Y][0-9][0-9ABEHMNPRV-Y]?)";
const INWARD = "[0-9][ABD-HJLNP-UW-Z]{2}";
export const UK_POSTCODE = new RegExp(`^(?:${OUTWARD} ${INWARD}|GIR 0AA)$`);
export const UK_POSTCODE_OR_DISTRICT = new RegExp(`^(?:${OUTWARD}(?: ${INWARD})?|GIR 0AA)$`);

/** Upper-cases and puts exactly one space before the inward code when present. */
export function normalizeUkPostcode(value: string): string {
  const compact = value.toUpperCase().replace(/\s+/g, "");
  if (compact.length >= 5 && /[0-9][A-Z]{2}$/.test(compact)) {
    return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
  }
  return compact;
}
