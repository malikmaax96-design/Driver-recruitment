import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { LIVE_LOCATIONS, getLiveLocation } from "@/config/locations";
import { cityMetadata } from "@/lib/content/metadata";

/** Only live locations exist; anything else is a 404 (no on-demand rendering). */
export const dynamicParams = false;

export function generateStaticParams(): { location: string }[] {
  return LIVE_LOCATIONS.map((l) => ({ location: l.slug }));
}

type Params = Promise<{ location: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const location = getLiveLocation((await params).location);
  return location ? cityMetadata(location) : {};
}

export default async function CityLandingPage({ params }: { params: Params }) {
  const location = getLiveLocation((await params).location);
  if (!location) notFound();
  return <LandingPage kind={{ kind: "city", location }} />;
}
