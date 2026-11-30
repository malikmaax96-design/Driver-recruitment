import { describe, expect, it } from "vitest";
import { findLaunchBlockers } from "./launch-check";
import { LIVE_LOCATIONS, LOCATIONS, findLocationConfigErrors, type LocationConfig } from "./locations";
import { placeholder } from "./placeholder";
import { SITE, type SiteConfig } from "./site";

const ready: LocationConfig = {
  slug: "aberdeen",
  city: "Aberdeen",
  depotArea: "Dyce",
  live: true,
  pay: { ownVan: { amountGbp: 180, upTo: true }, noVan: { amountGbp: 120, upTo: false } },
};

const readySite: SiteConfig = {
  ...SITE,
  company: {
    tradingName: "FRL Couriers",
    registeredName: "FRL Couriers Ltd",
    companyNumber: "00000000",
    registeredAddress: "1 Street, Town",
    contact: "jobs@example.com",
  },
  privacyPolicyHref: "https://example.com/privacy",
};

describe("locations config", () => {
  it("is valid and only Aberdeen is live", () => {
    expect(findLocationConfigErrors(LOCATIONS)).toEqual([]);
    expect(LIVE_LOCATIONS.map((l) => l.slug)).toEqual(["aberdeen"]);
  });

  it("catches duplicate, reserved and malformed slugs", () => {
    const errors = findLocationConfigErrors([ready, ready, { ...ready, slug: "thanks" }, { ...ready, slug: "Bad Slug" }]);
    expect(errors).toHaveLength(3);
  });
});

describe("launch check", () => {
  const base = { liveLocations: [ready], site: readySite, privacyPolicyFilled: true, siteUrl: "https://drive.example.co.uk" };

  it("passes when everything is filled in", () => {
    expect(findLaunchBlockers(base)).toEqual([]);
  });

  it("blocks the build while the no-van rate is a placeholder", () => {
    const blockers = findLaunchBlockers({
      ...base,
      liveLocations: [{ ...ready, pay: { ...ready.pay, noVan: placeholder("NO-VAN RATE") } }],
    });
    expect(blockers).toEqual(["src/config/locations.ts (aberdeen): fill in [NO-VAN RATE]"]);
  });

  it("ignores placeholders on locations that are not live", () => {
    expect(findLaunchBlockers(base)).toEqual([]);
  });

  it("blocks on company details, privacy policy and site URL", () => {
    const blockers = findLaunchBlockers({
      liveLocations: [ready],
      site: { ...readySite, company: { ...readySite.company, companyNumber: placeholder("COMPANY NUMBER") }, privacyPolicyHref: "/privacy" },
      privacyPolicyFilled: false,
      siteUrl: "http://insecure.example.com/",
    });
    expect(blockers).toHaveLength(3);
  });

  it("blocks the current repository config (placeholders still present)", () => {
    const blockers = findLaunchBlockers({ liveLocations: LIVE_LOCATIONS, site: SITE, privacyPolicyFilled: false, siteUrl: undefined });
    expect(blockers.some((b) => b.includes("[NO-VAN RATE]"))).toBe(true);
  });
});
