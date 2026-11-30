/**
 * Pre-launch guard. `next.config.ts` runs this at the start of every
 * production build and fails the build if anything is still a placeholder.
 * Uses relative imports only, because next.config.ts loads it directly.
 */
import { PRIVACY_POLICY } from "../content/privacy-policy";
import { LIVE_LOCATIONS, type LocationConfig } from "./locations";
import { isPlaceholder } from "./placeholder";
import { SITE, type SiteConfig } from "./site";

export interface LaunchCheckInput {
  readonly liveLocations: readonly LocationConfig[];
  readonly site: SiteConfig;
  readonly privacyPolicyFilled: boolean;
  readonly siteUrl: string | undefined;
}

export function findLaunchBlockers(input: LaunchCheckInput): string[] {
  const blockers: string[] = [];
  const need = (value: unknown, where: string): void => {
    if (isPlaceholder(value)) blockers.push(`${where}: fill in [${value.label}]`);
  };

  if (input.liveLocations.length === 0) {
    blockers.push("src/config/locations.ts: at least one location must have live: true");
  }
  for (const location of input.liveLocations) {
    const where = `src/config/locations.ts (${location.slug})`;
    need(location.depotArea, where);
    need(location.pay.ownVan, where);
    need(location.pay.noVan, where);
  }

  const { company } = input.site;
  need(company.registeredName, "src/config/site.ts company");
  need(company.companyNumber, "src/config/site.ts company");
  need(company.registeredAddress, "src/config/site.ts company");
  need(company.contact, "src/config/site.ts company");
  need(input.site.privacyPolicyHref, "src/config/site.ts privacyPolicyHref");
  if (input.site.privacyPolicyHref === "/privacy" && !input.privacyPolicyFilled) {
    blockers.push("src/content/privacy-policy.ts: privacyPolicyHref is /privacy but the policy text is still a placeholder");
  }

  if (!input.siteUrl) {
    blockers.push("Environment: set NEXT_PUBLIC_SITE_URL (e.g. https://drive.example.co.uk)");
  } else if (!/^https:\/\/[^/\s]+$/.test(input.siteUrl)) {
    blockers.push("Environment: NEXT_PUBLIC_SITE_URL must be https://host with no path or trailing slash");
  }
  return blockers;
}

export function assertReadyForLaunch(siteUrl: string | undefined): void {
  const blockers = findLaunchBlockers({
    liveLocations: LIVE_LOCATIONS,
    site: SITE,
    privacyPolicyFilled: !isPlaceholder(PRIVACY_POLICY),
    siteUrl,
  });
  if (blockers.length > 0) {
    throw new Error(
      `\n\nProduction build stopped: these details are still missing.\n- ${blockers.join("\n- ")}\n\n` +
        "Fill them in (see README.md, 'Before launch'), then build again.\n",
    );
  }
}
