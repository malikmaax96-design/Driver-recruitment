"use client";

import { useEffect } from "react";
import { ADS_CONFIG } from "@/lib/tracking/ads-config";
import { CONVERSION_COOKIE } from "@/lib/tracking/constants";
import { deleteCookie, readCookie } from "@/lib/tracking/cookies";
import { applyConsent } from "@/lib/tracking/consent-store";
import { sendConversion } from "@/lib/tracking/gtag";
import { useConsent } from "../consent/use-consent";

/**
 * Fires the Google Ads conversion once, on the thanks page only, and only if
 * (a) the server confirmed the email was sent (one-time cookie) and
 * (b) the visitor accepted cookies. Refreshing the page does not fire again.
 */
export function ConversionTracker() {
  const consent = useConsent();
  const choice = consent?.choice ?? null;

  useEffect(() => {
    if (consent === null) return;
    const transactionId = readCookie(CONVERSION_COOKIE);
    if (!ADS_CONFIG) {
      if (transactionId) deleteCookie(CONVERSION_COOKIE);
      return;
    }
    if (!transactionId || !/^[0-9a-f-]{36}$/.test(transactionId)) return;
    if (choice === null) return; // Wait for the visitor to choose.

    deleteCookie(CONVERSION_COOKIE);
    if (choice === "granted") {
      applyConsent("granted");
      sendConversion(ADS_CONFIG, transactionId);
    }
  }, [consent, choice]);

  return null;
}
