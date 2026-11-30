import { placeholder, type Fillable } from "../config/placeholder";

export interface PolicySection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export interface PrivacyPolicy {
  /** e.g. "30 November 2026" */
  readonly lastUpdated: string;
  readonly sections: readonly PolicySection[];
}

/**
 * The text shown at /privacy. Rendered as plain text (never as HTML).
 * Replace the placeholder with your real policy, or set
 * `privacyPolicyHref` in site.ts to the URL of an existing policy.
 */
export const PRIVACY_POLICY: Fillable<PrivacyPolicy> = placeholder("PRIVACY POLICY TEXT");
