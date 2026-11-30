/**
 * Google Ads IDs. These are public by design (they appear in every page
 * that runs the Google tag), so NEXT_PUBLIC_ is correct here.
 * If either is missing or malformed, tracking — and the cookie banner — are off.
 */
export interface AdsConfig {
  /** e.g. "AW-123456789" */
  readonly tagId: string;
  /** e.g. "AbC-D_efG-h12_34-567" */
  readonly conversionLabel: string;
}

function readAdsConfig(): AdsConfig | null {
  const tagId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  const conversionLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL?.trim();
  if (!tagId || !conversionLabel) return null;
  if (!/^AW-\d{6,15}$/.test(tagId) || !/^[A-Za-z0-9_-]{4,64}$/.test(conversionLabel)) return null;
  return { tagId, conversionLabel };
}

export const ADS_CONFIG: AdsConfig | null = readAdsConfig();
