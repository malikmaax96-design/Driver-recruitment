"use client";

import { useEffect, useRef } from "react";
import { applyConsent, consentStore } from "@/lib/tracking/consent-store";
import { useConsent } from "./use-consent";

interface ConsentBannerProps {
  readonly privacyHref: string;
}

/**
 * UK-style cookie choice: Accept and Reject are equally easy, nothing
 * non-essential runs until Accept. Rendered only when Google Ads is configured.
 */
export function ConsentBanner({ privacyHref }: ConsentBannerProps) {
  const consent = useConsent();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const settingsOpen = consent?.settingsOpen ?? false;

  // Restore a previous "Accept" on every page load.
  const storedChoice = consent?.choice ?? null;
  useEffect(() => {
    if (storedChoice === "granted") applyConsent("granted");
  }, [storedChoice]);

  // When reopened from "Cookie settings", move focus into the banner.
  useEffect(() => {
    if (settingsOpen) headingRef.current?.focus();
  }, [settingsOpen]);

  if (consent === null || (consent.choice !== null && !settingsOpen)) return null;

  return (
    <section
      aria-labelledby="cookie-banner-title"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white text-ink shadow-[0_-8px_24px_rgba(15,23,42,0.12)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:py-4 sm:items-center sm:gap-6">
        <div className="text-sm">
          <h2 id="cookie-banner-title" ref={headingRef} tabIndex={-1} className="font-bold">
            Cookies
          </h2>
          <p className="mt-1 text-ink-muted">
            We would like to use Google Ads cookies to measure our adverts. We only use them if you accept.{" "}
            <a
              href={privacyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-700 underline underline-offset-2"
            >
              Privacy policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex">
          <button
            type="button"
            onClick={() => consentStore.choose("denied")}
            className="min-h-12 rounded-lg border-2 border-brand-900 bg-white px-5 font-bold text-brand-900 hover:bg-brand-50"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => consentStore.choose("granted")}
            className="min-h-12 rounded-lg border-2 border-brand-900 bg-brand-900 px-5 font-bold text-white hover:bg-brand-800"
          >
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}
