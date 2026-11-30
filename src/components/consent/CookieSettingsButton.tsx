"use client";

import { consentStore } from "@/lib/tracking/consent-store";

export function CookieSettingsButton({ className }: { readonly className?: string }) {
  return (
    <button type="button" onClick={() => consentStore.openSettings()} className={className}>
      Cookie settings
    </button>
  );
}
