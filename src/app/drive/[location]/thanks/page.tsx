import { notFound } from "next/navigation";
import { ThanksPage } from "@/components/landing/ThanksPage";
import { LIVE_LOCATIONS, getLiveLocation } from "@/config/locations";
import { THANKS_METADATA } from "@/lib/content/metadata";

export const dynamicParams = false;
export const metadata = THANKS_METADATA;

export function generateStaticParams(): { location: string }[] {
  return LIVE_LOCATIONS.map((l) => ({ location: l.slug }));
}

export default async function CityThanksPage({ params }: { params: Promise<{ location: string }> }) {
  const location = getLiveLocation((await params).location);
  if (!location) notFound();
  return <ThanksPage areaName={location.city} />;
}
