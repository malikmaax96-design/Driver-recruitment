import { placeholder, type Fillable } from "./placeholder";

export interface DailyPay {
  readonly amountGbp: number;
  /** true → "up to £X a day"; false → "£X a day". */
  readonly upTo: boolean;
}

export interface LocationConfig {
  /** URL segment: /drive/{slug}. Lowercase letters, digits and hyphens. */
  readonly slug: string;
  readonly city: string;
  /** Depot area or postcode district shown on the page. */
  readonly depotArea: Fillable<string>;
  /** Only live locations get pages, appear in the area dropdown and the depot grid. */
  readonly live: boolean;
  readonly pay: {
    readonly ownVan: Fillable<DailyPay>;
    readonly noVan: Fillable<DailyPay>;
  };
}

/**
 * The single source of truth for every recruitment location.
 * Adding a city = adding one entry here (then set `live: true` when ready).
 */
export const LOCATIONS: readonly LocationConfig[] = [
  {
    slug: "aberdeen",
    city: "Aberdeen",
    depotArea: placeholder("ABERDEEN DEPOT AREA"),
    live: true,
    pay: {
      ownVan: { amountGbp: 180, upTo: true },
      noVan: placeholder("NO-VAN RATE"),
    },
  },
  {
    slug: "maidstone",
    city: "Maidstone",
    depotArea: placeholder("MAIDSTONE DEPOT AREA"),
    live: false,
    pay: { ownVan: placeholder("OWN-VAN RATE"), noVan: placeholder("NO-VAN RATE") },
  },
  {
    slug: "dartford",
    city: "Dartford",
    depotArea: placeholder("DARTFORD DEPOT AREA"),
    live: false,
    pay: { ownVan: placeholder("OWN-VAN RATE"), noVan: placeholder("NO-VAN RATE") },
  },
  {
    slug: "dover",
    city: "Dover",
    depotArea: placeholder("DOVER DEPOT AREA"),
    live: false,
    pay: { ownVan: placeholder("OWN-VAN RATE"), noVan: placeholder("NO-VAN RATE") },
  },
  {
    slug: "hemel-hempstead",
    city: "Hemel Hempstead",
    depotArea: placeholder("HEMEL HEMPSTEAD DEPOT AREA"),
    live: false,
    pay: { ownVan: placeholder("OWN-VAN RATE"), noVan: placeholder("NO-VAN RATE") },
  },
];

/** Value of the hidden `location` field on the nationwide /drive page. */
export const NATIONWIDE_LOCATION = "uk";

/** Path segments under /drive that can never be used as a location slug. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set(["thanks", NATIONWIDE_LOCATION]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Returns a list of problems with a locations list (empty = valid). */
export function findLocationConfigErrors(locations: readonly LocationConfig[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const location of locations) {
    if (!SLUG_PATTERN.test(location.slug)) {
      errors.push(`Location slug "${location.slug}" must be lowercase letters, digits and single hyphens.`);
    }
    if (RESERVED_SLUGS.has(location.slug)) {
      errors.push(`Location slug "${location.slug}" is reserved.`);
    }
    if (seen.has(location.slug)) {
      errors.push(`Location slug "${location.slug}" is used more than once.`);
    }
    seen.add(location.slug);
    if (location.city.trim().length === 0) {
      errors.push(`Location "${location.slug}" has an empty city name.`);
    }
  }
  return errors;
}

const configErrors = findLocationConfigErrors(LOCATIONS);
if (configErrors.length > 0) {
  throw new Error(`Invalid src/config/locations.ts:\n- ${configErrors.join("\n- ")}`);
}

export const LIVE_LOCATIONS: readonly LocationConfig[] = LOCATIONS.filter((l) => l.live);

export function getLiveLocation(slug: string): LocationConfig | undefined {
  return LIVE_LOCATIONS.find((l) => l.slug === slug);
}
