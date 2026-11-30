import type { Metadata } from "next";
import type { LocationConfig } from "../../config/locations";
import { isPlaceholder } from "../../config/placeholder";
import { formatDailyPay } from "./pay";

const SITE_NAME = "FRL Couriers";

function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_GB", title, description, url: path },
    twitter: { card: "summary", title, description },
  };
}

export function cityMetadata(location: LocationConfig): Metadata {
  const pay = isPlaceholder(location.pay.ownVan) ? "" : ` Earn ${formatDailyPay(location.pay.ownVan)} with your own van.`;
  return pageMetadata(
    `Multi-Drop Delivery Driver Jobs in ${location.city} | ${SITE_NAME}`,
    `Self-employed multi-drop delivery drivers needed in ${location.city}.${pay} Paid training. Van or no van. Apply online.`,
    `/drive/${location.slug}`,
  );
}

export function nationwideMetadata(): Metadata {
  return pageMetadata(
    `Multi-Drop Delivery Driver Jobs Across the UK | ${SITE_NAME}`,
    "Self-employed multi-drop delivery drivers needed across the UK. Paid training. Van or no van. Find your nearest depot and apply online.",
    "/drive",
  );
}

export const THANKS_METADATA: Metadata = {
  title: `Application sent | ${SITE_NAME}`,
  robots: { index: false, follow: false, nocache: true },
};
