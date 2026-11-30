import type { ReactNode } from "react";
import type { LocationConfig } from "@/config/locations";
import { fillableText } from "@/config/placeholder";
import type { Feature, FaqItem } from "@/lib/content/landing-content";
import { capitalizeFirst, formatDailyPay } from "@/lib/content/pay";
import { AttributionLink } from "./AttributionLink";
import { APPLY_ANCHOR } from "./Hero";
import { CheckIcon, ChevronIcon, PinIcon } from "./icons";

function Section({
  id,
  title,
  tone = "white",
  children,
}: {
  id: string;
  title: string;
  tone?: "white" | "tint";
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className={tone === "tint" ? "bg-surface" : "bg-white"}>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <h2 id={`${id}-title`} className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        <div className="mt-6 sm:mt-8">{children}</div>
      </div>
    </section>
  );
}

function FeatureGrid({ features }: { features: readonly Feature[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {features.map((feature) => (
        <li key={feature.title} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <CheckIcon />
          </span>
          <h3 className="mt-4 text-lg font-bold text-ink">{feature.title}</h3>
          <p className="mt-1 text-base text-ink-muted">{feature.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function BenefitsSection({ benefits }: { benefits: readonly Feature[] }) {
  return (
    <Section id="what-you-get" title="What you get">
      <FeatureGrid features={benefits} />
    </Section>
  );
}

export function RequirementsSection({ requirements }: { requirements: readonly Feature[] }) {
  return (
    <Section id="what-you-need" title="What you need" tone="tint">
      <FeatureGrid features={requirements} />
    </Section>
  );
}

export function DepotGridSection({ locations }: { locations: readonly LocationConfig[] }) {
  return (
    <Section id="depots" title="Find your nearest depot">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((location) => (
          <li key={location.slug}>
            <AttributionLink
              href={`/drive/${location.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 transition-colors hover:border-brand-700 sm:p-6"
            >
              <span className="flex items-center gap-2 text-xl font-bold text-ink">
                <PinIcon className="size-5 text-brand-700" />
                {location.city}
              </span>
              <span className="mt-1 text-sm text-ink-muted">Depot area: {fillableText(location.depotArea)}</span>
              <span className="mt-3 text-base text-ink">
                {capitalizeFirst(formatDailyPay(location.pay.ownVan))} with your own van
              </span>
              <span className="text-base text-ink">{capitalizeFirst(formatDailyPay(location.pay.noVan))} without a van</span>
              <span className="mt-4 font-bold text-brand-700 underline-offset-2 group-hover:underline">
                See {location.city} driver jobs
              </span>
            </AttributionLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function HowItWorksSection({ steps }: { steps: readonly Feature[] }) {
  return (
    <Section id="how-it-works" title="How it works" tone="tint">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4 rounded-2xl bg-white p-5 sm:flex-col sm:p-6">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lg font-extrabold text-white"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="text-lg font-bold text-ink">
                <span className="sr-only">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-1 text-base text-ink-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Native <details>/<summary>: keyboard and screen-reader accessible with zero JavaScript. */
export function FaqSection({ items }: { items: readonly FaqItem[] }) {
  return (
    <Section id="faq" title="Questions drivers ask">
      <div className="divide-y divide-line rounded-2xl border border-line">
        {items.map((item) => (
          <details key={item.question} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronIcon className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <p className="px-5 pb-5 text-base text-ink-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-title" className="on-dark bg-brand-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="final-cta-title" className="text-2xl font-extrabold tracking-tight">
          Ready to start driving?
        </h2>
        <a
          href={`#${APPLY_ANCHOR}`}
          className="flex min-h-14 w-full items-center justify-center rounded-xl bg-accent px-8 text-lg font-bold text-accent-ink hover:bg-accent-hover sm:w-auto"
        >
          Apply now
        </a>
      </div>
    </section>
  );
}

/**
 * Mobile-only bar. Pure CSS: hidden while any form field has focus, so it
 * never covers the field being typed into (see globals.css).
 */
export function StickyApplyBar() {
  return (
    <div className="sticky-apply fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.1)] backdrop-blur lg:hidden">
      <a
        href={`#${APPLY_ANCHOR}`}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent text-lg font-bold text-accent-ink hover:bg-accent-hover"
      >
        Apply now
      </a>
    </div>
  );
}
