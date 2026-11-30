import { placeholder, type Fillable } from "./placeholder";

export interface CompanyDetails {
  readonly tradingName: string;
  readonly registeredName: Fillable<string>;
  readonly companyNumber: Fillable<string>;
  readonly registeredAddress: Fillable<string>;
  /** Contact email and/or phone shown as plain text in the footer. */
  readonly contact: Fillable<string>;
}

export interface LogoConfig {
  /** Path under /public, e.g. "/logo.png". */
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
}

/** Optional FAQ answers. Each one appears on the page only when set. */
export interface OptionalFaqAnswers {
  readonly dbsPaidBy?: string;
  readonly trainingLength?: string;
  readonly workingDaysAndHours?: string;
  readonly howDriversArePaid?: string;
}

export interface SiteConfig {
  readonly company: CompanyDetails;
  /** "/privacy" (our page) or a full https:// URL to an existing policy. */
  readonly privacyPolicyHref: Fillable<string>;
  /** General pay line for the nationwide page. Leave undefined to show none. */
  readonly nationwidePayLine?: string;
  /** Minimum years holding a full UK licence. undefined = no minimum. */
  readonly minimumLicenceYears?: number;
  readonly logo?: LogoConfig;
  readonly faq: OptionalFaqAnswers;
}

export const SITE: SiteConfig = {
  company: {
    tradingName: "FRL Couriers",
    registeredName: placeholder("REGISTERED COMPANY NAME"),
    companyNumber: placeholder("COMPANY NUMBER"),
    registeredAddress: placeholder("REGISTERED ADDRESS"),
    contact: placeholder("CONTACT EMAIL OR PHONE"),
  },
  privacyPolicyHref: placeholder("PRIVACY POLICY"),
  faq: {},
};

/** Where privacy links point. Falls back to the /privacy placeholder page. */
export function privacyHref(): string {
  return typeof SITE.privacyPolicyHref === "string" ? SITE.privacyPolicyHref : "/privacy";
}
