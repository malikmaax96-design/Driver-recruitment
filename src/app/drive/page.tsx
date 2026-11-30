import { LandingPage } from "@/components/landing/LandingPage";
import { nationwideMetadata } from "@/lib/content/metadata";

export const metadata = nationwideMetadata();

export default function NationwideLandingPage() {
  return <LandingPage kind={{ kind: "nationwide" }} />;
}
