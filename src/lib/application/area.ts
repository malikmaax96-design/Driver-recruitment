import { LIVE_LOCATIONS, NATIONWIDE_LOCATION, type LocationConfig } from "../../config/locations";
import type { ApplicationArea } from "./schema";

/** Human label for the area a driver chose, e.g. "Aberdeen" or "Other area (AB21)". */
export function areaLabel(area: ApplicationArea, locations: readonly LocationConfig[] = LIVE_LOCATIONS): string {
  if (area.kind === "other") return `Other area (${area.postcode})`;
  return locations.find((l) => l.slug === area.slug)?.city ?? area.slug;
}

/** Path the form was submitted from. */
export function landingPath(location: string): string {
  return location === NATIONWIDE_LOCATION ? "/drive" : `/drive/${location}`;
}

export function thanksPath(location: string): string {
  return `${landingPath(location)}/thanks`;
}

export function pageLabel(location: string, locations: readonly LocationConfig[] = LIVE_LOCATIONS): string {
  if (location === NATIONWIDE_LOCATION) return `${landingPath(location)} (nationwide page)`;
  const city = locations.find((l) => l.slug === location)?.city ?? location;
  return `${landingPath(location)} (${city} page)`;
}
