"use client";

import { useSyncExternalStore } from "react";
import { consentStore, type ConsentSnapshot } from "@/lib/tracking/consent-store";

/** Returns null during SSR and the first hydration pass. */
export function useConsent(): ConsentSnapshot | null {
  return useSyncExternalStore(consentStore.subscribe, consentStore.getSnapshot, consentStore.getServerSnapshot);
}
