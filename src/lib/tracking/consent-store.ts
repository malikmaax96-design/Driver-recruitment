import { CONSENT_COOKIE, CONSENT_COOKIE_MAX_AGE_S } from "./constants";
import { deleteGoogleAdsCookies, readCookie, writeCookie } from "./cookies";
import { ADS_CONFIG } from "./ads-config";
import { loadGoogleTag, updateGoogleConsent } from "./gtag";

/**
 * Cookie consent state, shared by the banner, the footer "Cookie settings"
 * button and the thanks-page conversion. Consumed with useSyncExternalStore.
 */

export type ConsentChoice = "granted" | "denied";
export interface ConsentSnapshot {
  /** null = the visitor has not chosen yet. */
  readonly choice: ConsentChoice | null;
  readonly settingsOpen: boolean;
}

const listeners = new Set<() => void>();
let snapshot: ConsentSnapshot | undefined;

function readStoredChoice(): ConsentChoice | null {
  const value = readCookie(CONSENT_COOKIE);
  return value === "granted" || value === "denied" ? value : null;
}

function emit(next: ConsentSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

export const consentStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): ConsentSnapshot {
    return (snapshot ??= { choice: readStoredChoice(), settingsOpen: false });
  },
  /** During SSR nothing is known; the banner renders only on the client. */
  getServerSnapshot(): ConsentSnapshot | null {
    return null;
  },
  choose(choice: ConsentChoice): void {
    writeCookie(CONSENT_COOKIE, choice, CONSENT_COOKIE_MAX_AGE_S);
    applyConsent(choice);
    emit({ choice, settingsOpen: false });
  },
  openSettings(): void {
    emit({ ...consentStore.getSnapshot(), settingsOpen: true });
  },
};

/** Puts the Google tag into the state matching the visitor's choice. */
export function applyConsent(choice: ConsentChoice | null): void {
  if (!ADS_CONFIG) return;
  if (choice === "granted") {
    loadGoogleTag(ADS_CONFIG);
  } else if (choice === "denied") {
    // Only matters if the tag was loaded earlier in this visit.
    updateGoogleConsent("denied");
    deleteGoogleAdsCookies();
  }
}
