/** Client-readable, one-time marker set only after an application email was really sent. */
export const CONVERSION_COOKIE = "frl_conv";
export const CONVERSION_COOKIE_MAX_AGE_S = 15 * 60;

/** Stores the visitor's cookie choice: "granted" or "denied". */
export const CONSENT_COOKIE = "frl_consent";
export const CONSENT_COOKIE_MAX_AGE_S = 180 * 24 * 60 * 60;
