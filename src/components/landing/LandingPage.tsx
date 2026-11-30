import { LIVE_LOCATIONS, NATIONWIDE_LOCATION } from "@/config/locations";
import { privacyHref } from "@/config/site";
import { buildLandingContent, type LandingKind } from "@/lib/content/landing-content";
import { ApplicationForm, type FormVariant } from "../application-form/ApplicationForm";
import { Hero, type HeroImage } from "./Hero";
import { SiteFooter } from "./SiteFooter";
import {
  BenefitsSection,
  DepotGridSection,
  FaqSection,
  FinalCta,
  HowItWorksSection,
  RequirementsSection,
  StickyApplyBar,
} from "./sections";

interface LandingPageProps {
  readonly kind: LandingKind;
  readonly heroImage?: HeroImage;
}

/** One design for every recruitment page: city pages and the nationwide page. */
export function LandingPage({ kind, heroImage }: LandingPageProps) {
  const content = buildLandingContent(kind);
  const variant: FormVariant =
    kind.kind === "city"
      ? { kind: "city", location: kind.location.slug }
      : {
          kind: "nationwide",
          location: NATIONWIDE_LOCATION,
          areas: LIVE_LOCATIONS.map((l) => ({ slug: l.slug, city: l.city })),
        };

  return (
    <>
      <main>
        <Hero
          content={content}
          image={heroImage}
          form={
            <ApplicationForm variant={variant} nationwideLocation={NATIONWIDE_LOCATION} privacyHref={privacyHref()} />
          }
        />
        <BenefitsSection benefits={content.benefits} />
        {kind.kind === "nationwide" ? <DepotGridSection locations={LIVE_LOCATIONS} /> : null}
        <RequirementsSection requirements={content.requirements} />
        <HowItWorksSection steps={content.steps} />
        <FaqSection items={content.faq} />
        <FinalCta />
      </main>
      <SiteFooter withStickyBar />
      <StickyApplyBar />
    </>
  );
}
