import type { AdsConfig } from "./ads-config";

/**
 * Google tag with Consent Mode v2, "basic" implementation: gtag.js is not
 * downloaded at all until the visitor accepts, so nothing is sent to
 * Google before consent.
 */

type GtagArgs = [command: string, ...args: unknown[]];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArgs) => void;
  }
}

const CONSENT_KEYS = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"] as const;

function consentState(value: "granted" | "denied"): Record<(typeof CONSENT_KEYS)[number], string> {
  return Object.fromEntries(CONSENT_KEYS.map((key) => [key, value])) as Record<(typeof CONSENT_KEYS)[number], string>;
}

function gtag(...args: GtagArgs): void {
  window.dataLayer ??= [];
  // gtag.js requires the Arguments-like object, not a plain array.
  window.gtag ??= function gtagShim() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag(...args);
}

let loaded = false;

/** Called only after the visitor has accepted. Safe to call more than once. */
export function loadGoogleTag(config: AdsConfig): void {
  if (loaded) {
    updateGoogleConsent("granted");
    return;
  }
  loaded = true;
  // Order matters: consent default, then the visitor's grant, then config.
  gtag("consent", "default", consentState("denied"));
  gtag("consent", "update", consentState("granted"));
  gtag("set", "ads_data_redaction", true);
  gtag("js", new Date());
  gtag("config", config.tagId);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.tagId)}`;
  document.head.appendChild(script);
}

export function updateGoogleConsent(value: "granted" | "denied"): void {
  if (!loaded) return;
  gtag("consent", "update", consentState(value));
}

export function sendConversion(config: AdsConfig, transactionId: string): void {
  if (!loaded) return;
  gtag("event", "conversion", {
    send_to: `${config.tagId}/${config.conversionLabel}`,
    transaction_id: transactionId,
  });
}
