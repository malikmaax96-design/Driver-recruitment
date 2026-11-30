import { ATTRIBUTION_PARAMS } from "./fields";
import { sanitizeAttribution, type Attribution } from "./form-data";

/** Reads gclid and UTM values from the current page URL (browser only). */
export function readAttributionFromUrl(): Attribution {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return sanitizeAttribution((name) => params.get(name));
}

/** Appends the current page's attribution parameters to an internal path. */
export function withAttribution(path: string): string {
  const attribution = readAttributionFromUrl();
  const query = new URLSearchParams();
  for (const name of ATTRIBUTION_PARAMS) {
    const value = attribution[name];
    if (value) query.set(name, value);
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}
