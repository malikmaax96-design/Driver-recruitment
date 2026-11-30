import Image from "next/image";
import type { ReactNode } from "react";
import type { LandingContent } from "@/lib/content/landing-content";
import { BrandBar } from "./BrandBar";
import { ArrowDownIcon, CheckIcon, PinIcon } from "./icons";

export interface HeroImage {
  readonly src: string;
  readonly alt: string;
}

interface HeroProps {
  readonly content: LandingContent;
  readonly form: ReactNode;
  readonly image?: HeroImage;
}

export const APPLY_ANCHOR = "apply";

export function Hero({ content, form, image }: HeroProps) {
  return (
    <header className="on-dark relative isolate overflow-hidden bg-brand-900 text-white">
      {image ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-25"
        />
      ) : null}
      <BrandBar />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-4 pb-8 sm:gap-8 sm:pt-6 sm:pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-12 lg:pt-10 lg:pb-16">
        <div className="lg:pt-6">
          <h1 className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
            {content.headline}
          </h1>
          {content.payLine ? (
            <p className="mt-3 text-lg font-bold text-accent sm:mt-4 sm:text-2xl">{content.payLine}</p>
          ) : null}
          {content.payNote ? <p className="mt-1 text-[0.9375rem] text-white/85 sm:text-lg">{content.payNote}</p> : null}
          <p className="mt-3 flex items-center gap-1.5 text-[0.9375rem] font-medium text-white/85 sm:mt-4 sm:text-base">
            <PinIcon className="size-5 shrink-0 text-accent" />
            {content.locationLine}
          </p>
          <ul className="mt-4 space-y-2 sm:mt-6 sm:space-y-3">
            {content.trustPoints.map((point) => (
              <li key={point} className="flex items-center gap-3 text-base font-semibold sm:text-lg">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink sm:size-7">
                  <CheckIcon className="size-4" />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <a
            href={`#${APPLY_ANCHOR}`}
            className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-lg font-bold text-accent-ink shadow-sm hover:bg-accent-hover sm:w-auto sm:justify-self-start lg:hidden"
          >
            Apply now
            <ArrowDownIcon />
          </a>
        </div>

        <section
          id={APPLY_ANCHOR}
          aria-labelledby="apply-title"
          className="scroll-mt-4 rounded-2xl bg-white p-5 text-ink shadow-xl ring-1 ring-black/5 sm:p-7"
        >
          <h2 id="apply-title" className="text-2xl font-extrabold tracking-tight">
            Apply now
          </h2>
          <p className="mt-1 mb-5 text-base text-ink-muted">Fill in the form and we will call you.</p>
          {form}
        </section>
      </div>
    </header>
  );
}
